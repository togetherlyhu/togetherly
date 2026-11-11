import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createPortalSession } from '$lib/server/services/stripe';
import { checkRateLimit } from '$lib/server/services/rateLimit';

export const POST: RequestHandler = async ({ locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;
	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const rateLimitKey = `billing_portal:${couple.id}`;
	if (!checkRateLimit(rateLimitKey, 10, 60_000)) {
		return json({ error: 'Túl sok kérés. Próbáld újra később.' }, { status: 429 });
	}

	try {
		const url = await createPortalSession(participant, couple);
		return json({ url });
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Internal server error';
		return json({ error: message }, { status: 403 });
	}
};