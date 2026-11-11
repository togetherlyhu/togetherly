import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getStripe } from '$lib/server/services/stripe';
import { handleStripeEvent } from '$lib/server/services/billing';
import { config } from '$lib/server/config/env';
import { logger } from '$lib/server/services/logging/logger';

export const POST: RequestHandler = async ({ request }) => {
	if (!config.stripe.webhookSecret) {
		logger.error({ category: 'Payment', event: 'Webhook secret not configured' });
		return json({ error: 'Webhook not configured' }, { status: 500 });
	}

	const signature = request.headers.get('stripe-signature');
	if (!signature) {
		return json({ error: 'Missing signature' }, { status: 400 });
	}

	const rawBody = await request.text();
	const stripe = getStripe();

	let event;
	try {
		event = stripe.webhooks.constructEvent(rawBody, signature, config.stripe.webhookSecret);
	} catch (err) {
		logger.warn({ category: 'Payment', event: 'Invalid webhook signature', error: err });
		return json({ error: 'Invalid signature' }, { status: 400 });
	}

	try {
		await handleStripeEvent(event);
		return json({ received: true });
	} catch (err) {
		logger.error({ category: 'Payment', event: 'Webhook handler failed', error: err });
		return json({ error: 'Webhook processing failed' }, { status: 500 });
	}
};
