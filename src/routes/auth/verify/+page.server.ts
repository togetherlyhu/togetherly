import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	verifyCode,
	createSession,
	createVerificationCode,
	SESSION_COOKIE_NAME,
	findParticipantByEmail
} from '$lib/server/services/auth';
import { sendVerificationEmail } from '$lib/server/services/email';
import { getDeviceInfo } from '$lib/server/services/deviceInfo';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { getSetting } from '$lib/server/config/settings';
import { isAdminEmail, assignAdminRole } from '$lib/server/services/admin';

export const load: PageServerLoad = async ({ url, locals }) => {
	if (locals.participant) throw redirect(302, '/dashboard');

	const participantId = url.searchParams.get('participantId');
	const email = url.searchParams.get('email');
	const coupleCreated = url.searchParams.get('coupleCreated') === '1';

	if (!participantId && !email) throw redirect(302, '/auth');

	let maintenanceMode = false;
	let registrationPaused = false;
	try {
		maintenanceMode = await getSetting('maintenanceMode');
		registrationPaused = await getSetting('registrationPaused');
	} catch {
		// ignore
	}

	return { participantId, email, coupleCreated, maintenanceMode, registrationPaused };
};

export const actions = {
	verify: async ({ request, cookies, locals }) => {
		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString() || null;
		const email = formData.get('email')?.toString() || null;
		const code = formData.get('code')?.toString().trim();

		if ((!participantId && !email) || !code) {
			setToastCookie(cookies, 'auth_error');
			return fail(400, { error: 'Hiányzó adatok.', step: 'verify' });
		}

		const rateLimitKey = participantId ? `verify:${participantId}` : `verify:${email}`;
		if (!checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000)) {
			setToastCookie(cookies, 'rate_limited');
			return fail(429, {
				error: 'Túl sok próbálkozás. Kérjük, várj 15 percet.',
				step: 'verify'
			});
		}

		try {
			let maintenanceMode = false;
			let registrationPaused = false;
			try {
				maintenanceMode = await getSetting('maintenanceMode');
				registrationPaused = await getSetting('registrationPaused');
			} catch {
				// ignore
			}

			if (maintenanceMode) {
				if (participantId) {
					const { db } = await import('$lib/server/db');
					const { participants } = await import('$lib/server/db/schema');
					const { eq } = await import('drizzle-orm');

					const [participant] = await db
						.select({ email: participants.email })
						.from(participants)
						.where(eq(participants.id, participantId))
						.limit(1);

					if (!participant || !isAdminEmail(participant.email)) {
						setToastCookie(cookies, 'maintenance_blocked');
						return fail(403, {
							error: 'Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.',
							step: 'verify'
						});
					}
				} else if (email && !isAdminEmail(email)) {
					setToastCookie(cookies, 'maintenance_blocked');
					return fail(403, {
						error: 'Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.',
						step: 'verify'
					});
				}
			}

			if (!participantId && email && registrationPaused && !isAdminEmail(email)) {
				setToastCookie(cookies, 'registration_paused');
				return fail(403, {
					error:
						'Az új regisztrációk jelenleg szünetelnek. Csak a meglévő felhasználók tudnak bejelentkezni.',
					step: 'verify'
				});
			}
		} catch (e) {
			if (e && typeof e === 'object' && 'status' in e) throw e;
			logger.error({
				category: 'Authentication',
				event: 'Maintenance check error in verify',
				error: e
			});
		}

		const result = await verifyCode(participantId, code, email ?? undefined);

		if (!result.success) {
			setToastCookie(cookies, 'auth_error');
			return fail(400, {
				error: 'Érvénytelen vagy lejárt kód. Próbáld újra.',
				step: 'verify'
			});
		}

		const actualParticipantId = result.participantId!;

		const sessionToken = await createSession(actualParticipantId, locals.ip, locals.userAgent);

		cookies.set(SESSION_COOKIE_NAME, sessionToken, {
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: 30 * 24 * 60 * 60
		});

		try {
			const { config } = await import('$lib/server/config/env');
			const { db } = await import('$lib/server/db');
			const { participants } = await import('$lib/server/db/schema');
			const { eq } = await import('drizzle-orm');

			const [participant] = await db
				.select({ email: participants.email, role: participants.role })
				.from(participants)
				.where(eq(participants.id, actualParticipantId))
				.limit(1);

			if (
				participant &&
				config.admin.email &&
				participant.email.toLowerCase() === config.admin.email
			) {
				if (participant.role !== 'admin') {
					await db
						.update(participants)
						.set({ role: 'admin' })
						.where(eq(participants.id, actualParticipantId));
				}

				try {
					await assignAdminRole(actualParticipantId, 'super_admin');
				} catch {
					// best-effort; don't block login
				}
			}
		} catch {
			// best-effort; don't block login
		}

		setToastCookie(cookies, 'login_success');
		throw redirect(302, '/dashboard');
	},

	resend: async ({ request, cookies, locals }) => {
		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString() || null;
		const email = formData.get('email')?.toString() || null;

		if (!participantId && !email) {
			setToastCookie(cookies, 'auth_error');
			return fail(400, { error: 'Hiányzó adatok.', step: 'resend' });
		}

		const rateLimitKey = participantId ? `resend:${participantId}` : `resend:${email}`;
		if (!checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000)) {
			setToastCookie(cookies, 'rate_limited');
			return fail(429, {
				error: 'Túl sok újraküldés. Kérjük, várj 15 percet.',
				step: 'resend'
			});
		}

		try {
			let targetEmail: string | null = null;

			if (participantId) {
				const { db } = await import('$lib/server/db');
				const { participants } = await import('$lib/server/db/schema');
				const { eq } = await import('drizzle-orm');

				const [participant] = await db
					.select({ email: participants.email })
					.from(participants)
					.where(eq(participants.id, participantId))
					.limit(1);

				if (!participant) {
					setToastCookie(cookies, 'auth_error');
					return fail(400, { error: 'Nem található ilyen felhasználó.', step: 'resend' });
				}

				targetEmail = participant.email;
			} else if (email) {
				targetEmail = email;
			}

			if (!targetEmail) {
				setToastCookie(cookies, 'auth_error');
				return fail(400, { error: 'Nem található ilyen felhasználó.', step: 'resend' });
			}

			let maintenanceMode = false;
			let registrationPaused = false;
			try {
				maintenanceMode = await getSetting('maintenanceMode');
				registrationPaused = await getSetting('registrationPaused');
			} catch {
				// ignore
			}

			if (maintenanceMode && !isAdminEmail(targetEmail)) {
				setToastCookie(cookies, 'maintenance_blocked');
				return fail(403, {
					error: 'Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.',
					step: 'resend'
				});
			}

			if (
				!participantId &&
				email &&
				registrationPaused &&
				!isAdminEmail(targetEmail) &&
				!(await findParticipantByEmail(targetEmail))
			) {
				setToastCookie(cookies, 'registration_paused');
				return fail(403, {
					error:
						'Az új regisztrációk jelenleg szünetelnek. Csak a meglévő felhasználók tudnak bejelentkezni.',
					step: 'resend'
				});
			}

			if (participantId) {
				const code = await createVerificationCode(participantId);
				const deviceInfo = await getDeviceInfo(locals.ip, locals.userAgent);
				await sendVerificationEmail(targetEmail, code, deviceInfo);
			} else {
				const existing = await findParticipantByEmail(targetEmail);
				const code = await createVerificationCode(
					existing?.id ?? null,
					existing ? undefined : targetEmail
				);
				const deviceInfo = await getDeviceInfo(locals.ip, locals.userAgent);
				await sendVerificationEmail(targetEmail, code, deviceInfo);
			}

			setToastCookie(cookies, 'resend_success');
			return { success: true, step: 'resend' };
		} catch (e) {
			logger.error({ category: 'Authentication', event: 'Resend code error', error: e });
			setToastCookie(cookies, 'auth_error');
			return fail(500, { error: 'Valami hiba történt. Próbáld újra.', step: 'resend' });
		}
	}
} satisfies Actions;
