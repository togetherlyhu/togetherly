import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { findParticipantByEmail, createVerificationCode } from '$lib/server/services/auth';
import { sendVerificationEmail } from '$lib/server/services/email';
import { getDeviceInfo } from '$lib/server/services/deviceInfo';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { getSetting } from '$lib/server/config/settings';
import { isAdminEmail } from '$lib/server/services/admin';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.participant) throw redirect(302, '/dashboard');

	let maintenanceMode = false;
	try {
		maintenanceMode = await getSetting('maintenanceMode');
	} catch {
		// ignore
	}

	return { maintenanceMode };
};

export const actions = {
	default: async ({ request, cookies, locals }) => {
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
			let maintenanceMode = false;
			try {
				maintenanceMode = await getSetting('maintenanceMode');
			} catch {
				// ignore
			}

			if (maintenanceMode && !isAdminEmail(email)) {
				setToastCookie(cookies, 'maintenance_blocked');
				return fail(403, {
					error: 'Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.'
				});
			}

			const existingParticipant = await findParticipantByEmail(email);
			const participantId = existingParticipant?.id ?? null;

			const code = await createVerificationCode(participantId, participantId ? undefined : email);
			const deviceInfo = await getDeviceInfo(locals.ip, locals.userAgent);
			await sendVerificationEmail(email, code, deviceInfo);

			if (existingParticipant) {
				throw redirect(302, `/auth/verify?participantId=${existingParticipant.id}`);
			} else {
				throw redirect(302, `/auth/verify?email=${encodeURIComponent(email)}`);
			}
		} catch (e) {
			if (e && typeof e === 'object' && 'status' in e) throw e;
			logger.error({ category: 'Authentication', event: 'Auth error', error: e });
			setToastCookie(cookies, 'auth_error');
			return fail(500, {
				error: 'Valami hiba történt. Kérjük, próbáld újra.'
			});
		}
	}
} satisfies Actions;
