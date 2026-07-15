import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	findParticipantByEmail,
	createParticipant,
	createVerificationCode
} from '$lib/server/services/auth';
import { sendVerificationEmail } from '$lib/server/services/email';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.participant) throw redirect(302, '/dashboard');
	return {};
};

export const actions = {
	default: async ({ request, cookies }) => {
		const formData = await request.formData();
		const email = formData.get('email')?.toString().toLowerCase().trim();

		if (!email || !email.includes('@')) {
			setToastCookie(cookies, 'invalid_email');
			return fail(400, { error: 'Kérjük, adj meg egy érvényes email címet.' });
		}

		const rateLimitKey = `auth:${email}`;
		if (!checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000)) {
			setToastCookie(cookies, 'rate_limited');
			return fail(429, {
				error: 'Túl sok próbálkozás. Kérjük, várj 15 percet, és próbáld újra.'
			});
		}

		try {
			let participant = await findParticipantByEmail(email);

			if (!participant) {
				participant = await createParticipant('', email, 'owner');
				logger.info(`New participant created via auth: ${email}`);
			}

			const code = await createVerificationCode(participant.id);
			await sendVerificationEmail(email, code);

			throw redirect(302, `/auth/verify?participantId=${participant.id}`);
		} catch (e) {
			if (e && typeof e === 'object' && 'status' in e) throw e;
			logger.error('Auth error', e instanceof Error ? { error: e.message } : undefined);
			setToastCookie(cookies, 'auth_error');
			return fail(500, {
				error: 'Valami hiba történt. Kérjük, próbáld újra.'
			});
		}
	}
} satisfies Actions;
