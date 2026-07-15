import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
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

export const load: PageServerLoad = async ({ url }) => {
	const planId = url.searchParams.get('planId');

	if (!planId) {
		throw error(400, 'Hiányzó azonosító.');
	}

	const rows = await db.select().from(dates).where(eq(dates.id, planId)).limit(1);

	if (rows.length === 0) {
		throw error(404, 'A randi terv nem található.');
	}

	const plan = rows[0];

	return {
		plan: {
			id: plan.id,
			title: plan.title,
			dateType:
				plan.dateType === 'custom'
					? (plan.dateTypeCustom ?? 'Egyedi terv')
					: findOptionLabel(DATE_TYPE_OPTIONS, plan.dateType),
			dateTypeRaw: plan.dateType,
			mood: findOptionLabel(MOOD_OPTIONS, plan.mood),
			date: formatHungarianDateLong(plan.preferredDate),
			time: plan.preferredTimeExact ?? findOptionLabel(TIME_SLOT_OPTIONS, plan.preferredTimeSlot),
			budget: formatBudget(plan.budget, plan.budgetCurrency ?? 'EUR'),
			indoorOutdoor: plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabad ég alatt',
			food:
				plan.food === 'custom'
					? (plan.foodCustom ?? 'Egyedi kívánság')
					: findOptionLabel(FOOD_OPTIONS, plan.food),
			weather: findOptionLabel(WEATHER_OPTIONS, plan.weather),
			travelDistance:
				plan.travelDistance === 'unlimited'
					? 'Bárhova elmegyünk'
					: findOptionLabel(TRAVEL_DISTANCE_OPTIONS, plan.travelDistance),
			dressCode: findOptionLabel(DRESS_CODE_OPTIONS, plan.dressCode),
			surpriseLevel: describeSurpriseLevel(plan.surpriseLevel),
			notes: plan.notes
		}
	};
};
