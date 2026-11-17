import { error, redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, memories, photos, participants, files } from '$lib/server/db/schema';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { formatBudget } from '$lib/utils/currency';
import { formatHungarianDateLong } from '$lib/utils/date';
import {
	DATE_TYPE_OPTIONS,
	MOOD_OPTIONS,
	FOOD_OPTIONS,
	WEATHER_OPTIONS,
	TRAVEL_DISTANCE_OPTIONS,
	DRESS_CODE_OPTIONS,
	TIME_SLOT_OPTIONS,
	findOptionLabel,
	describeSurpriseLevel
} from '$lib/data/questions';
import { logger } from '$lib/server/services/logging/logger';
import { config } from '$lib/server/config/env';
import { setToastCookie } from '$lib/server/services/toast';
import { sendDateChangeNotification } from '$lib/server/services/email';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [date] = await db
		.select()
		.from(dates)
		.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
		.limit(1);

	if (!date) throw error(404, 'Randi nem található.');

	const dateMemories = await db
		.select()
		.from(memories)
		.where(eq(memories.dateId, date.id))
		.orderBy(desc(memories.createdAt));

	const memoryIds = dateMemories.map((m) => m.id);
	const memoryPhotos =
		memoryIds.length > 0
			? await db
					.select({
						id: photos.id,
						memoryId: photos.memoryId,
						storageUrl: photos.storageUrl,
						alt: photos.alt,
						fileId: photos.fileId,
						sortOrder: photos.sortOrder,
						uploadedAt: photos.uploadedAt,
						mimeType: files.mimeType,
						originalName: files.originalName
					})
					.from(photos)
					.leftJoin(files, eq(photos.fileId, files.id))
					.where(inArray(photos.memoryId, memoryIds))
					.orderBy(photos.sortOrder)
			: [];

	const { getPublicUrl } = await import('$lib/server/services/r2');

	const photosByMemory = new Map<string, typeof memoryPhotos>();
	for (const photo of memoryPhotos) {
		const list = photosByMemory.get(photo.memoryId) ?? [];
		list.push({ ...photo, storageUrl: getPublicUrl(photo.storageUrl) });
		photosByMemory.set(photo.memoryId, list);
	}

	const maxPerDate = config.memories.maxPerDate;

	const creator = await db
		.select({ name: participants.name })
		.from(participants)
		.where(eq(participants.id, date.createdBy))
		.limit(1);

	return {
		date: {
			...date,
			dateTypeLabel:
				date.dateType === 'custom'
					? (date.dateTypeCustom ?? 'Egyedi terv')
					: findOptionLabel(DATE_TYPE_OPTIONS, date.dateType),
			moodLabel: findOptionLabel(MOOD_OPTIONS, date.mood),
			dateLabel: formatHungarianDateLong(date.preferredDate),
			timeLabel:
				date.preferredTimeExact ?? findOptionLabel(TIME_SLOT_OPTIONS, date.preferredTimeSlot),
			budgetLabel: formatBudget(date.budget, date.budgetCurrency ?? 'EUR'),
			indoorOutdoorLabel: date.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabad ég alatt',
			foodLabel:
				date.food === 'custom'
					? (date.foodCustom ?? 'Egyedi kívánság')
					: findOptionLabel(FOOD_OPTIONS, date.food),
			weatherLabel: findOptionLabel(WEATHER_OPTIONS, date.weather),
			travelDistanceLabel:
				date.travelDistance === 'unlimited'
					? 'Bárhova elmegyünk'
					: findOptionLabel(TRAVEL_DISTANCE_OPTIONS, date.travelDistance),
			dressCodeLabel: findOptionLabel(DRESS_CODE_OPTIONS, date.dressCode),
			surpriseLevelLabel: describeSurpriseLevel(date.surpriseLevel),
			creatorName: creator[0]?.name ?? 'Ismeretlen'
		},
		memories: dateMemories.map((m) => ({
			...m,
			photos: photosByMemory.get(m.id) ?? []
		})),
		canAddMemory: maxPerDate === 0 || dateMemories.length < maxPerDate
	};
};

export const actions = {
	updateStatus: async ({ request, params, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const status = formData.get('status')?.toString();

		if (!status || !['idea', 'planned', 'completed', 'cancelled'].includes(status)) {
			return fail(400, { error: 'Érvénytelen státusz.' });
		}

		const [date] = await db
			.select()
			.from(dates)
			.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
			.limit(1);

		if (!date) return fail(404, { error: 'Randi nem található.' });

		try {
			await db
				.update(dates)
				.set({ status, updatedAt: new Date() })
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)));

			const coupleParticipants = await db
				.select({ name: participants.name, email: participants.email })
				.from(participants)
				.where(eq(participants.coupleId, locals.couple.id));

			const actorName = locals.participant.name || 'Valaki';
			const recipients = coupleParticipants.map((p) => ({ name: p.name, email: p.email }));
			const coupleName = locals.couple.displayName || locals.couple.name || 'Ti ketten';

			sendDateChangeNotification(
				date.title || 'Randi',
				'updated',
				actorName,
				recipients,
				date.id,
				coupleName
			).catch((e) =>
				logger.error({
					category: 'Email',
					event: 'Failed to send status change notification',
					error: e
				})
			);

			logger.audit({
				category: 'Date',
				event: 'Date status changed',
				userId: locals.participant.id,
				spaceId: locals.couple.id,
				metadata: { dateId: params.dateId, newStatus: status }
			});
		} catch (e) {
			logger.error({ category: 'Date', event: 'Failed to update date status', error: e });
			return fail(500, { error: 'Nem sikerült frissíteni a státuszt.' });
		}

		setToastCookie(cookies, 'status_updated');
		return { success: true };
	},
	deleteMemory: async ({ request, params, locals }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const memoryId = formData.get('memoryId')?.toString();

		if (!memoryId) return fail(400, { error: 'Hiányzó emlék azonosító.' });

		try {
			const [memory] = await db
				.select({ id: memories.id })
				.from(memories)
				.where(and(eq(memories.id, memoryId), eq(memories.dateId, params.dateId)))
				.limit(1);

			if (!memory) return fail(404, { error: 'Emlék nem található.' });

			await db.delete(photos).where(eq(photos.memoryId, memory.id));
			await db.delete(memories).where(eq(memories.id, memory.id));

			logger.info({
				category: 'Memory',
				event: 'Memory deleted',
				metadata: { memoryId: memory.id, dateId: params.dateId }
			});
		} catch (e) {
			logger.error({ category: 'Memory', event: 'Failed to delete memory', error: e });
			return fail(500, { error: 'Nem sikerült törölni az emléket.' });
		}

		return { success: true };
	},
	deleteDate: async ({ params, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const [date] = await db
			.select()
			.from(dates)
			.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
			.limit(1);

		if (!date) return fail(404, { error: 'Randi nem található.' });

		const dateTitle = date.title || 'Randi';
		const coupleName = locals.couple.displayName || locals.couple.name || 'Ti ketten';

		try {
			await db.delete(memories).where(eq(memories.dateId, date.id));
			await db.delete(dates).where(eq(dates.id, date.id));

			const coupleParticipants = await db
				.select({ name: participants.name, email: participants.email })
				.from(participants)
				.where(eq(participants.coupleId, locals.couple.id));

			const actorName = locals.participant.name || 'Valaki';
			const recipients = coupleParticipants.map((p) => ({ name: p.name, email: p.email }));

			sendDateChangeNotification(
				dateTitle,
				'deleted',
				actorName,
				recipients,
				date.id,
				coupleName
			).catch((e) =>
				logger.error({
					category: 'Email',
					event: 'Failed to send date delete notification',
					error: e
				})
			);

			logger.audit({
				category: 'Date',
				event: 'Date deleted',
				userId: locals.participant.id,
				spaceId: locals.couple.id,
				metadata: { dateId: date.id }
			});
		} catch (e) {
			logger.error({ category: 'Date', event: 'Failed to delete date', error: e });
			return fail(500, { error: 'Nem sikerült törölni a randit.' });
		}

		setToastCookie(cookies, 'date_deleted');
		throw redirect(302, '/dashboard');
	}
} satisfies Actions;
