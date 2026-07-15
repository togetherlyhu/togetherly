import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { couples, dates, participants } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { setToastCookie } from '$lib/server/services/toast';
import { sendCoupleNameChangedNotification } from '$lib/server/services/email';
import { logger } from '$lib/server/services/logging/logger';
import { TIME_SLOT_OPTIONS, findOptionLabel } from '$lib/data/questions';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(desc(dates.createdAt));

	const coupleParticipants = await db
		.select({
			name: participants.name,
			email: participants.email
		})
		.from(participants)
		.where(eq(participants.coupleId, locals.couple.id));

	return {
		couple: locals.couple,
		dates: coupleDates.map((d) => ({
			...d,
			timeLabel: d.preferredTimeExact
				? `${findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)} • ${d.preferredTimeExact}`
				: findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)
		})),
		participants: coupleParticipants,
		participantName: locals.participant.name
	};
};

export const actions = {
	updateName: async ({ request, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const displayName = formData.get('displayName')?.toString().trim() || null;

		if (displayName && displayName.length > 50) {
			return fail(400, { error: 'A név legfeljebb 50 karakter lehet.' });
		}

		const oldName = locals.couple.displayName || locals.couple.name || 'Ti ketten';

		await db
			.update(couples)
			.set({ displayName, updatedAt: new Date() })
			.where(eq(couples.id, locals.couple.id));

		const newName = displayName || locals.couple.name || 'Ti ketten';

		if (newName !== oldName) {
			const coupleParticipants = await db
				.select({ name: participants.name, email: participants.email })
				.from(participants)
				.where(eq(participants.coupleId, locals.couple.id));

			const actorName = locals.participant.name || 'Valaki';
			const recipients = coupleParticipants.map((p) => ({
				name: p.name || 'Valaki',
				email: p.email
			}));

			sendCoupleNameChangedNotification(actorName, newName, recipients).catch((err) => {
				logger.error(
					'Failed to send couple name change notification',
					err instanceof Error ? { error: err.message } : undefined
				);
			});
		}

		setToastCookie(cookies, 'name_updated');
		return { success: true };
	}
} satisfies Actions;
