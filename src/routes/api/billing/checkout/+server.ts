import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createCheckoutSession } from '$lib/server/services/stripe';
import { checkRateLimit } from '$lib/server/services/rateLimit';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;
	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const rateLimitKey = `billing_checkout:${couple.id}`;
	if (!checkRateLimit(rateLimitKey, 10, 60_000)) {
		return json({ error: 'Túl sok kérés. Próbáld újra később.' }, { status: 429 });
	}

	let body: { plan?: string };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid request body' }, { status: 400 });
	}

	const plan = body?.plan;
	if (plan !== 'monthly' && plan !== 'yearly') {
		return json({ error: 'Invalid plan' }, { status: 400 });
	}

	try {
		const url = await createCheckoutSession(participant, couple, plan);
		return json({ url });
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Internal server error';
		if (message.includes('already has an active')) {
			return json({ error: 'A párotok már rendelkezik Togetherly Plus előfizetéssel.' }, { status: 409 });
		}
		return json({ error: message }, { status: 400 });
	}
};