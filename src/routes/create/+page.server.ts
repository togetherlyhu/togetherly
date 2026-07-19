import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { couples, participants, couplePreferences } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { createVerificationCode } from '$lib/server/services/auth';
import { sendInvitationEmail } from '$lib/server/services/email';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { logger } from '$lib/server/services/logging/logger';
import { setToastCookie } from '$lib/server/services/toast';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (locals.participant.coupleId) throw redirect(302, '/dashboard');

	return {
		participantName: locals.participant.name || '',
		participantEmail: locals.participant.email
	};
};

export const actions = {
	submit: async ({ request, locals, cookies }) => {
		if (!locals.participant) throw redirect(302, '/auth');

		const formData = await request.formData();
		const ownerName = formData.get('ownerName')?.toString().trim();
		const ownerEmail = locals.participant.email;
		const partnerName = formData.get('partnerName')?.toString().trim();
		const partnerEmail = formData.get('partnerEmail')?.toString().toLowerCase().trim();

		logger.info({
			category: 'Space',
			event: 'Create form submitted',
			metadata: {
				ownerName: ownerName ?? '(missing)',
				ownerNameLength: ownerName?.length ?? 0,
				partnerName: partnerName ?? '(missing)',
				partnerEmail: partnerEmail ?? '(missing)',
				allKeys: [...formData.keys()]
			}
		});
		const favoriteDateTypes = formData.get('favoriteDateTypes')?.toString() || '';
		const interests = formData.get('interests')?.toString() || '';
		const budgetPreference = formData.get('budgetPreference')?.toString() || '';
		const preferredActivities = formData.get('preferredActivities')?.toString() || '';
		const dislikes = formData.get('dislikes')?.toString() || '';
		const spaceName = formData.get('spaceName')?.toString().trim() || '';

		if (!ownerName) {
			return fail(400, { error: 'Kérjük, add meg a neved.' });
		}
		if (!partnerName || !partnerEmail) {
			return fail(400, { error: 'Kérjük, add meg a partnered adatait.' });
		}
		if (!partnerEmail.includes('@')) {
			return fail(400, { error: 'Kérjük, adj meg egy érvényes email címet a partnerednek.' });
		}

		const rateLimitKey = `create:${locals.participant.id}`;
		if (!checkRateLimit(rateLimitKey, 1, 60 * 60 * 1000)) {
			return fail(429, {
				error: 'Túl sok próbálkozás. Kérjük, várj egy órát.'
			});
		}

		try {
			// 1. Create couple
			const [couple] = await db
				.insert(couples)
				.values({
					name: `${ownerName} + ${partnerName}`,
					displayName: spaceName || null
				})
				.returning();

			// 2. Update owner's participant with couple_id and name
			await db
				.update(participants)
				.set({
					name: ownerName,
					coupleId: couple.id
				})
				.where(eq(participants.id, locals.participant.id));

			// 3. Create partner participant
			const [partner] = await db
				.insert(participants)
				.values({
					name: partnerName,
					email: partnerEmail,
					role: 'partner',
					coupleId: couple.id
				})
				.returning();

			// 4. Save preferences
			const parseList = (s: string) =>
				s
					? s
							.split(',')
							.map((s) => s.trim())
							.filter(Boolean)
					: [];

			await db.insert(couplePreferences).values({
				coupleId: couple.id,
				participantId: locals.participant.id,
				favoriteDateTypes: parseList(favoriteDateTypes),
				interests: parseList(interests),
				budgetPreference: budgetPreference || null,
				preferredActivities: parseList(preferredActivities),
				dislikes: parseList(dislikes)
			});

			// 5. Send invitation email to partner
			const inviteCode = await createVerificationCode(partner.id);
			await sendInvitationEmail(partnerEmail, partnerName, ownerName, inviteCode);

			logger.info({ category: 'Space', event: 'Couple created', metadata: { coupleId: couple.id, ownerName, partnerName } });

			setToastCookie(cookies, 'couple_created');
			throw redirect(302, '/dashboard');
		} catch (e) {
			if (e && typeof e === 'object' && 'status' in e) throw e;
			logger.error({ category: 'Space', event: 'Failed to create couple', error: e });
			return fail(500, {
				error: 'Valami hiba történt. Kérjük, próbáld újra.'
			});
		}
	}
} satisfies Actions;
