import Stripe from 'stripe';
import { db } from '../db';
import {
	subscriptions,
	stripeEvents,
	subscriptionHistory,
	coupleEntitlements,
	participants,
	couples,
	stripeCustomers
} from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { config } from '../config/env';
import { getBaseUrl } from '../config/settings';
import { logger } from './logging/logger';
import { syncCoupleEntitlements } from './entitlements';

function planFromPrice(priceId: string): 'monthly' | 'yearly' {
	if (priceId && priceId === config.stripe.priceYearly) return 'yearly';
	return 'monthly';
}

export async function recordSubscriptionHistory(params: {
	subscriptionId: string | null;
	coupleId: string | null;
	eventType: string;
	previousStatus?: string | null;
	newStatus?: string | null;
	metadata?: Record<string, unknown>;
}) {
	await db.insert(subscriptionHistory).values({
		subscriptionId: params.subscriptionId,
		coupleId: params.coupleId,
		eventType: params.eventType,
		previousStatus: params.previousStatus ?? null,
		newStatus: params.newStatus ?? null,
		metadata: params.metadata ?? null
	});
}

export async function upsertSubscriptionFromStripe(
	stripeSub: Stripe.Subscription,
	eventType: string
): Promise<{ coupleId: string; participantId: string; previousStatus: string | null }> {
	const meta = (stripeSub.metadata ?? {}) as Record<string, string>;
	let coupleId = meta.coupleId;
	let participantId = meta.participantId || meta.billingOwnerParticipantId;

	const [existing] = await db
		.select()
		.from(subscriptions)
		.where(eq(subscriptions.stripeSubscriptionId, stripeSub.id))
		.limit(1);

	if (existing) {
		coupleId = coupleId || existing.coupleId;
		participantId = participantId || existing.billingOwnerParticipantId;
	}

	if (!coupleId || !participantId) {
		throw new Error('Stripe subscription missing couple/participant metadata');
	}

	const priceId = stripeSub.items?.data?.[0]?.price?.id ?? '';
	const plan = planFromPrice(priceId || (meta.plan === 'yearly' ? config.stripe.priceYearly! : config.stripe.priceMonthly!));
	const item = stripeSub.items?.data?.[0];
	const periodStart = item?.current_period_start ? new Date(item.current_period_start * 1000) : null;
	const periodEnd = item?.current_period_end ? new Date(item.current_period_end * 1000) : null;
	const canceledAt = stripeSub.canceled_at ? new Date(stripeSub.canceled_at * 1000) : null;

	const values = {
		coupleId,
		billingOwnerParticipantId: participantId,
		stripeCustomerId: typeof stripeSub.customer === 'string' ? stripeSub.customer : stripeSub.customer.id,
		stripeSubscriptionId: stripeSub.id,
		stripePriceId: priceId || (plan === 'yearly' ? config.stripe.priceYearly! : config.stripe.priceMonthly!),
		plan,
		status: stripeSub.status,
		currentPeriodStart: periodStart,
		currentPeriodEnd: periodEnd,
		cancelAtPeriodEnd: !!stripeSub.cancel_at_period_end || (stripeSub.status === 'active' && !!stripeSub.canceled_at),
		canceledAt,
		updatedAt: new Date()
	};

	const previousStatus = existing?.status ?? null;

	if (existing) {
		await db.update(subscriptions).set(values).where(eq(subscriptions.id, existing.id));
	} else {
		await db
			.insert(subscriptions)
			.values(values)
			.onConflictDoUpdate({
				target: subscriptions.stripeSubscriptionId,
				set: values
			});
	}

	await recordSubscriptionHistory({
		subscriptionId: existing?.id ?? null,
		coupleId,
		eventType,
		previousStatus,
		newStatus: stripeSub.status,
		metadata: { stripeSubscriptionId: stripeSub.id, plan }
	});

	await syncCoupleEntitlements(coupleId);

	logger.info({
		category: 'Payment',
		event: 'Subscription synchronized',
		metadata: { coupleId, participantId, status: stripeSub.status, plan }
	});

	return { coupleId, participantId, previousStatus };
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
	// Idempotency: insert event row; if already present, skip if processed.
	const [inserted] = await db
		.insert(stripeEvents)
		.values({
			stripeEventId: event.id,
			eventType: event.type,
			processingStatus: 'pending',
			payload: event as unknown as Record<string, unknown>
		})
		.onConflictDoNothing()
		.returning();

	if (!inserted) {
		const [existing] = await db
			.select()
			.from(stripeEvents)
			.where(eq(stripeEvents.stripeEventId, event.id))
			.limit(1);
		if (existing?.processingStatus === 'processed') {
			logger.info({ category: 'Payment', event: 'Duplicate Stripe event skipped', metadata: { eventId: event.id } });
			return;
		}
	}

	try {
		const stripe = (await import('./stripe')).getStripe();

		switch (event.type) {
			case 'checkout.session.completed':
			case 'checkout.session.async_payment_succeeded': {
				const session = event.data.object as Stripe.Checkout.Session;
				if (session.subscription) {
					const subId = typeof session.subscription === 'string' ? session.subscription : session.subscription.id;
					const stripeSub = await stripe.subscriptions.retrieve(subId);
					const { coupleId, participantId } = await upsertSubscriptionFromStripe(stripeSub, event.type);
					// activation email
					const [p] = await db.select().from(participants).where(eq(participants.id, participantId)).limit(1);
					if (p?.email) {
						const { sendSubscriptionActivatedEmail } = await import('./email');
						await sendSubscriptionActivatedEmail(p.email, p.name, coupleId);
					}
				}
				break;
			}
			case 'checkout.session.expired':
			case 'checkout.session.async_payment_failed': {
				logger.info({ category: 'Payment', event: event.type, metadata: { sessionId: (event.data.object as Stripe.Checkout.Session).id } });
				break;
			}
			case 'customer.subscription.created':
			case 'customer.subscription.updated':
			case 'customer.subscription.paused':
			case 'customer.subscription.resumed': {
				const sub = event.data.object as Stripe.Subscription;
				const { coupleId, participantId, previousStatus } = await upsertSubscriptionFromStripe(sub, event.type);
				// cancellation scheduled email
				if (sub.cancel_at_period_end) {
					const [p] = await db.select().from(participants).where(eq(participants.id, participantId)).limit(1);
					if (p?.email) {
						const { sendSubscriptionCanceledEmail } = await import('./email');
						const cancelItem = sub.items?.data?.[0];
await sendSubscriptionCanceledEmail(p.email, p.name, cancelItem?.current_period_end ? new Date(cancelItem.current_period_end * 1000) : null);
					}
				}
				break;
			}
			case 'customer.subscription.deleted': {
				const sub = event.data.object as Stripe.Subscription;
				const { coupleId, participantId } = await upsertSubscriptionFromStripe(sub, event.type);
				const [p] = await db.select().from(participants).where(eq(participants.id, participantId)).limit(1);
				if (p?.email) {
					const { sendSubscriptionExpiredEmail } = await import('./email');
					await sendSubscriptionExpiredEmail(p.email, p.name);
				}
				break;
			}
			case 'invoice.paid': {
				const invoice = event.data.object as Stripe.Invoice;
				const subRef = invoice.parent?.subscription_details?.subscription;
				if (subRef) {
					const subId = typeof subRef === 'string' ? subRef : subRef.id;
					const stripeSub = await stripe.subscriptions.retrieve(subId);
					await upsertSubscriptionFromStripe(stripeSub, event.type);
				}
				// renewal email for cycle invoices
				if (invoice.billing_reason === 'subscription_cycle') {
					const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
					if (customerId) {
						const [sc] = await db.select().from(stripeCustomers).where(eq(stripeCustomers.stripeCustomerId, customerId)).limit(1);
						if (sc) {
							const [p] = await db.select().from(participants).where(eq(participants.id, sc.participantId)).limit(1);
							if (p?.email) {
								const { sendSubscriptionRenewedEmail } = await import('./email');
								await sendSubscriptionRenewedEmail(p.email, p.name, invoice.period_end ? new Date(invoice.period_end * 1000) : null);
							}
						}
					}
				}
				break;
			}
			case 'invoice.payment_failed': {
				const invoice = event.data.object as Stripe.Invoice;
				const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
				if (customerId) {
					const [sc] = await db.select().from(stripeCustomers).where(eq(stripeCustomers.stripeCustomerId, customerId)).limit(1);
					if (sc) {
						const [p] = await db.select().from(participants).where(eq(participants.id, sc.participantId)).limit(1);
						if (p?.email) {
							const { sendPaymentFailedEmail } = await import('./email');
							await sendPaymentFailedEmail(p.email, p.name);
						}
					}
				}
				break;
			}
			case 'invoice.payment_action_required': {
				const invoice = event.data.object as Stripe.Invoice;
				const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id;
				if (customerId) {
					const [sc] = await db.select().from(stripeCustomers).where(eq(stripeCustomers.stripeCustomerId, customerId)).limit(1);
					if (sc) {
						const [p] = await db.select().from(participants).where(eq(participants.id, sc.participantId)).limit(1);
						if (p?.email) {
							const { sendPaymentActionRequiredEmail } = await import('./email');
							await sendPaymentActionRequiredEmail(p.email, p.name);
						}
					}
				}
				break;
			}
			case 'invoice.finalized':
			case 'invoice.voided': {
				logger.info({ category: 'Payment', event: event.type, metadata: { invoiceId: (event.data.object as Stripe.Invoice).id } });
				break;
			}
			default:
				logger.info({ category: 'Payment', event: 'Unhandled Stripe event', metadata: { type: event.type } });
		}

		await db
			.update(stripeEvents)
			.set({ processingStatus: 'processed', processedAt: new Date() })
			.where(eq(stripeEvents.stripeEventId, event.id));
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		const cause = (err as { cause?: unknown })?.cause;
		await db
			.update(stripeEvents)
			.set({ processingStatus: 'failed', errorMessage: message })
			.where(eq(stripeEvents.stripeEventId, event.id));
		logger.error({ category: 'Payment', event: 'Stripe event processing failed', error: err, metadata: { eventId: event.id, type: event.type, cause } });
		throw err;
	}
}
