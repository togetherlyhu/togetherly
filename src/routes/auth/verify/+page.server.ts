import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	verifyCode,
	createSession,
	createVerificationCode,
	SESSION_COOKIE_NAME
} from '$lib/server/services/auth';
import { sendVerificationEmail } from '$lib/server/services/email';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ url, locals }) => {
	if (locals.participant) throw redirect(302, '/dashboard');

	const participantId = url.searchParams.get('participantId');
	const coupleCreated = url.searchParams.get('coupleCreated') === '1';
	if (!participantId) throw redirect(302, '/auth');

	return { participantId, coupleCreated };
};

export const actions = {
	verify: async ({ request, cookies }) => {
		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString();
		const code = formData.get('code')?.toString().trim();

		if (!participantId || !code) {
			return fail(400, { error: 'Hiányzó adatok.', step: 'verify' });
		}

		const rateLimitKey = `verify:${participantId}`;
		if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
			return fail(429, {
				error: 'Túl sok próbálkozás. Kérjük, várj 15 percet.',
				step: 'verify'
			});
		}

		const result = await verifyCode(participantId, code);

		if (!result.success) {
			return fail(400, {
				error: 'Érvénytelen vagy lejárt kód. Próbáld újra.',
				step: 'verify'
			});
		}

		const sessionToken = await createSession(
			participantId
			// ip and ua could be passed from event if needed
		);

		cookies.set(SESSION_COOKIE_NAME, sessionToken, {
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: 30 * 24 * 60 * 60
		});

		throw redirect(302, '/dashboard');
	},

	resend: async ({ request }) => {
		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString();

		if (!participantId) {
			return fail(400, { error: 'Hiányzó adatok.', step: 'resend' });
		}

		const rateLimitKey = `resend:${participantId}`;
		if (!checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000)) {
			return fail(429, {
				error: 'Túl sok újraküldés. Kérjük, várj 15 percet.',
				step: 'resend'
			});
		}

		try {
			const { db } = await import('$lib/server/db');
			const { participants } = await import('$lib/server/db/schema');
			const { eq } = await import('drizzle-orm');

			const [participant] = await db
				.select()
				.from(participants)
				.where(eq(participants.id, participantId))
				.limit(1);

			if (!participant) {
				return fail(400, { error: 'Nem található ilyen felhasználó.', step: 'resend' });
			}

			const code = await createVerificationCode(participantId);
			await sendVerificationEmail(participant.email, code);

			return { success: true, step: 'resend' };
		} catch (e) {
			logger.error('Resend code error', e instanceof Error ? { error: e.message } : undefined);
			return fail(500, { error: 'Valami hiba történt. Próbáld újra.', step: 'resend' });
		}
	}
} satisfies Actions;
