import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { couples, dates, participants, files, memories } from '$lib/server/db/schema';
import { eq, and, isNull, desc, inArray } from 'drizzle-orm';
import { setToastCookie } from '$lib/server/services/toast';
import { sendCoupleNameChangedNotification } from '$lib/server/services/email';
import { logger } from '$lib/server/services/logging/logger';
import { TIME_SLOT_OPTIONS, findOptionLabel } from '$lib/data/questions';
import { getDownloadUrl } from '$lib/server/services/upload';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(desc(dates.createdAt));

	const coupleParticipants = await db
		.select({
			id: participants.id,
			name: participants.name,
			email: participants.email
		})
		.from(participants)
		.where(eq(participants.coupleId, locals.couple.id));

	// Fetch all avatars and banner in parallel
	const coupleId = locals.couple.id;
	const [avatarResults, bannerUrl] = await Promise.all([
		Promise.all(
			coupleParticipants.map(async (p) => {
				try {
					const [avatar] = await db
						.select({ id: files.id })
						.from(files)
						.where(
							and(
								eq(files.coupleId, coupleId),
								eq(files.entityType, 'avatar'),
								eq(files.avatarOf, p.id),
								eq(files.uploadStatus, 'completed'),
								isNull(files.deletedAt)
							)
						)
						.orderBy(desc(files.createdAt))
						.limit(1);
					if (!avatar) return { participantId: p.id, url: null };
					const result = await getDownloadUrl(coupleId, avatar.id, 'medium');
					return { participantId: p.id, url: result.url };
				} catch {
					return { participantId: p.id, url: null };
				}
			})
		),
		(async () => {
			try {
				const [bannerFile] = await db
					.select({ id: files.id })
					.from(files)
					.where(
						and(
							eq(files.coupleId, coupleId),
							eq(files.entityType, 'couple_banner'),
							eq(files.uploadStatus, 'completed'),
							isNull(files.deletedAt)
						)
					)
					.orderBy(desc(files.createdAt))
					.limit(1);
				if (!bannerFile) return null;
				const result = await getDownloadUrl(coupleId, bannerFile.id, 'medium');
				return result.url;
			} catch {
				return null;
			}
		})()
	]);

	const avatarUrls: Record<string, string> = {};
	for (const r of avatarResults) {
		if (r.url) avatarUrls[r.participantId] = r.url;
	}

	// Memory count for this couple's dates
	let memoryCount = 0;
	if (coupleDates.length > 0) {
		const dateIds = coupleDates.map((d) => d.id);
		const memoryRows = await db
			.select({ id: memories.id })
			.from(memories)
			.where(inArray(memories.dateId, dateIds));
		memoryCount = memoryRows.length;
	}

	return {
		couple: locals.couple,
		dates: coupleDates.map((d) => ({
			...d,
			timeLabel: d.preferredTimeExact
				? `${findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)} • ${d.preferredTimeExact}`
				: findOptionLabel(TIME_SLOT_OPTIONS, d.preferredTimeSlot)
		})),
		participants: coupleParticipants.map((p) => ({
			...p,
			avatarUrl: avatarUrls[p.id] || null
		})),
		participantName: locals.participant.name,
		bannerUrl,
		memoryCount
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
				logger.error({
					category: 'Email',
					event: 'Failed to send couple name change notification',
					error: err
				});
			});
		}

		setToastCookie(cookies, 'name_updated');
		return { success: true };
	}
} satisfies Actions;
