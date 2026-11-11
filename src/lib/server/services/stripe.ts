import Stripe from 'stripe';
import { db } from '../db';
import { stripeCustomers, subscriptions, participants, couples } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { config } from '../config/env';
import { getBaseUrl } from '../config/settings';
import { logger } from './logging/logger';

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
	if (!config.stripe.secretKey) {
		throw new Error('STRIPE_SECRET_KEY is not configured');
	}
	if (!stripeClient) {
		stripeClient = new Stripe(config.stripe.secretKey);
	}
	return stripeClient;
}

export async function getOrCreateStripeCustomer(
	participant: typeof participants.$inferSelect,
	couple: typeof couples.$inferSelect
): Promise<string> {
	const [existing] = await db
		.select()
		.from(stripeCustomers)
		.where(eq(stripeCustomers.participantId, participant.id))
		.limit(1);

	if (existing) return existing.stripeCustomerId;

	const stripe = getStripe();
	const customer = await stripe.customers.create({
		email: participant.email,
		name: participant.name || undefined,
		metadata: {
			participantId: participant.id,
			coupleId: couple.id
		}
	});

	await db
		.insert(stripeCustomers)
		.values({
			participantId: participant.id,
			coupleId: couple.id,
			stripeCustomerId: customer.id
		})
		.onConflictDoNothing();

	const [row] = await db
		.select()
		.from(stripeCustomers)
		.where(eq(stripeCustomers.participantId, participant.id))
		.limit(1);

	if (!row) throw new Error('Failed to persist Stripe customer');
	return row.stripeCustomerId;
}

async function hasActiveSubscription(coupleId: string): Promise<boolean> {
	const rows = await db.select().from(subscriptions).where(eq(subscriptions.coupleId, coupleId));
	const now = new Date();
	return rows.some((s) => {
		if (['active', 'trialing', 'past_due'].includes(s.status)) {
			if (!s.currentPeriodEnd) return true;
			return new Date(s.currentPeriodEnd) > now;
		}
		return false;
	});
}

export async function createCheckoutSession(
	participant: typeof participants.$inferSelect,
	couple: typeof couples.$inferSelect,
	plan: 'monthly' | 'yearly'
): Promise<string> {
	if (await hasActiveSubscription(couple.id)) {
		throw new Error('Couple already has an active Plus subscription');
	}

	const priceId = plan === 'monthly' ? config.stripe.priceMonthly : config.stripe.priceYearly;
	if (!priceId) throw new Error('Stripe price ID is not configured for the selected plan');

	const customerId = await getOrCreateStripeCustomer(participant, couple);
	const stripe = getStripe();
	const baseUrl = await getBaseUrl();

	const session = await stripe.checkout.sessions.create({
		mode: 'subscription',
		customer: customerId,
		billing_address_collection: 'required',
		...(config.stripe.paymentMethodConfiguration
			? {
					payment_method_configuration: config.stripe.paymentMethodConfiguration,
					managed_payments: { enabled: false },
					automatic_tax: { enabled: true }
				}
			: {}),
		line_items: [{ price: priceId, quantity: 1 }],
		success_url: `${baseUrl}/dashboard/billing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${baseUrl}/dashboard/billing?checkout=canceled`,
		metadata: {
			coupleId: couple.id,
			participantId: participant.id,
			plan
		},
		subscription_data: {
			metadata: {
				coupleId: couple.id,
				participantId: participant.id,
				plan
			}
		},
		allow_promotion_codes: true
	});

	if (!session.url) throw new Error('Failed to create checkout session');
	logger.info({
		category: 'Payment',
		event: 'Checkout session created',
		metadata: { coupleId: couple.id, participantId: participant.id, plan }
	});
	return session.url;
}

export async function createPortalSession(
	participant: typeof participants.$inferSelect,
	couple: typeof couples.$inferSelect
): Promise<string> {
	const [sub] = await db
		.select()
		.from(subscriptions)
		.where(and(eq(subscriptions.coupleId, couple.id), eq(subscriptions.billingOwnerParticipantId, participant.id)))
		.orderBy(subscriptions.createdAt)
		.limit(1);

	// allow portal if customer exists even without subscription? Require subscription owner
	if (!sub) {
		throw new Error('You are not the billing owner of this couple');
	}

	const stripe = getStripe();
	const baseUrl = await getBaseUrl();
	const session = await stripe.billingPortal.sessions.create({
		customer: sub.stripeCustomerId,
		return_url: `${baseUrl}/dashboard/billing`
	});

	if (!session.url) throw new Error('Failed to create portal session');
	return session.url;
}
