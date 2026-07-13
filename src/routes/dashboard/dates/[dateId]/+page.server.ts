import { error, redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, memories, participants } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { formatEuro } from '$lib/utils/currency';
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
			budgetLabel: formatEuro(date.budget),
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
		memories: dateMemories,
		canAddMemory: maxPerDate === 0 || dateMemories.length < maxPerDate
	};
};

export const actions = {
	updateStatus: async ({ request, params, locals }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const status = formData.get('status')?.toString();

		if (!status || !['idea', 'planned', 'completed', 'cancelled'].includes(status)) {
			return fail(400, { error: 'Érvénytelen státusz.' });
		}

		try {
			await db
				.update(dates)
				.set({ status, updatedAt: new Date() })
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)));
		} catch (e) {
			logger.error(
				'Failed to update date status',
				e instanceof Error ? { error: e.message } : undefined
			);
			return fail(500, { error: 'Nem sikerült frissíteni a státuszt.' });
		}

		return { success: true };
	}
} satisfies Actions;
