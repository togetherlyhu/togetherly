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

export const load: PageServerLoad = async ({ params }) => {
	let date;

	try {
		[date] = await db.select().from(dates).where(eq(dates.id, params.dateId)).limit(1);
	} catch {
		throw error(404, 'A randi nem található.');
	}

	if (!date) {
		throw error(404, 'A randi nem található.');
	}

	return {
		date: {
			id: date.id,
			title: date.title,
			dateType:
				date.dateType === 'custom'
					? (date.dateTypeCustom ?? 'Egyedi terv')
					: findOptionLabel(DATE_TYPE_OPTIONS, date.dateType),
			mood: findOptionLabel(MOOD_OPTIONS, date.mood),
			date: formatHungarianDateLong(date.preferredDate),
			time: date.preferredTimeExact
				? `${findOptionLabel(TIME_SLOT_OPTIONS, date.preferredTimeSlot)} • ${date.preferredTimeExact}`
				: findOptionLabel(TIME_SLOT_OPTIONS, date.preferredTimeSlot),
			budget: formatBudget(date.budget, date.budgetCurrency ?? 'EUR'),
			indoorOutdoor: date.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabad ég alatt',
			food:
				date.food === 'custom'
					? (date.foodCustom ?? 'Egyedi kívánság')
					: findOptionLabel(FOOD_OPTIONS, date.food),
			weather: findOptionLabel(WEATHER_OPTIONS, date.weather),
			travelDistance:
				date.travelDistance === 'unlimited'
					? 'Bárhova elmegyünk'
					: findOptionLabel(TRAVEL_DISTANCE_OPTIONS, date.travelDistance),
			dressCode: findOptionLabel(DRESS_CODE_OPTIONS, date.dressCode),
			surpriseLevel: describeSurpriseLevel(date.surpriseLevel),
			notes: date.notes
		}
	};
};
