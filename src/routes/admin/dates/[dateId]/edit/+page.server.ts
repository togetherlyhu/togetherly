import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { dates } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { generateCalendarEvent } from '$lib/server/services/calendar';
import type { DatePlanInput } from '$lib/types/datePlan';
import {
	DATE_TYPE_OPTIONS,
	MOOD_OPTIONS,
	FOOD_OPTIONS,
	WEATHER_OPTIONS,
	TRAVEL_DISTANCE_OPTIONS,
	DRESS_CODE_OPTIONS,
	TIME_SLOT_OPTIONS
} from '$lib/data/questions';

export const load: PageServerLoad = async ({ locals, params }) => {
	requireAdmin(locals.isAdmin);

	const [date] = await db.select().from(dates).where(eq(dates.id, params.dateId)).limit(1);
	if (!date) throw redirect(302, '/admin/dates');

	return {
		date: {
			id: date.id,
			title: date.title ?? '',
			status: date.status,
			dateType: date.dateType,
			dateTypeCustom: date.dateTypeCustom ?? '',
			mood: date.mood,
			budget: date.budget,
			budgetCurrency: date.budgetCurrency ?? 'EUR',
			preferredDate: date.preferredDate,
			preferredTimeSlot: date.preferredTimeSlot,
			preferredTimeExact: date.preferredTimeExact ?? '',
			indoorOutdoor: date.indoorOutdoor,
			food: date.food,
			foodCustom: date.foodCustom ?? '',
			weather: date.weather,
			travelDistance: date.travelDistance,
			dressCode: date.dressCode,
			surpriseLevel: date.surpriseLevel,
			notes: date.notes ?? ''
		}
	};
};

export const actions = {
	update: async ({ request, params, locals, cookies }) => {
		requireAdmin(locals.isAdmin);

		const formData = await request.formData();
		const title = formData.get('title')?.toString().trim() || 'Randi';
		const status = formData.get('status')?.toString() || 'idea';
		const dateType = formData.get('dateType')?.toString() || 'custom';
		const dateTypeCustom = formData.get('dateTypeCustom')?.toString().trim() || null;
		const mood = formData.get('mood')?.toString() || 'cozy';
		const preferredDate = formData.get('preferredDate')?.toString();
		const preferredTimeSlot = formData.get('preferredTimeSlot')?.toString();
		const preferredTimeExact = formData.get('preferredTimeExact')?.toString().trim() || null;
		const budget = parseInt(formData.get('budget')?.toString() ?? '0', 10);
		const VALID_CURRENCIES = ['EUR', 'USD', 'HUF', 'GBP', 'CHF'];
		const rawCurrency = formData.get('budgetCurrency')?.toString()?.trim() || 'EUR';
		const budgetCurrency = VALID_CURRENCIES.includes(rawCurrency) ? rawCurrency : 'EUR';
		const indoorOutdoor = formData.get('indoorOutdoor')?.toString() || 'indoor';
		const food = formData.get('food')?.toString() || 'anything';
		const foodCustom = formData.get('foodCustom')?.toString().trim() || null;
		const weather = formData.get('weather')?.toString() || 'no-preference';
		const travelDistance = formData.get('travelDistance')?.toString() || '30';
		const dressCode = formData.get('dressCode')?.toString() || 'casual';
		const surpriseLevel = parseInt(formData.get('surpriseLevel')?.toString() ?? '50', 10);
		const notes = formData.get('notes')?.toString().trim() || null;

		if (!preferredDate || !preferredTimeSlot) {
			return fail(400, { error: 'Hiányzó adatok.' });
		}

		const todayStr = new Date().toISOString().slice(0, 10);
		if (preferredDate < todayStr) {
			return fail(400, { error: 'Nem lehet múltbéli dátumot választani.' });
		}

		if (isNaN(budget) || budget < 0) {
			return fail(400, { error: 'Érvénytelen költségvetés.' });
		}

		if (!['idea', 'planned', 'completed', 'cancelled'].includes(status)) {
			return fail(400, { error: 'Érvénytelen státusz.' });
		}

		const [existing] = await db.select().from(dates).where(eq(dates.id, params.dateId)).limit(1);

		if (!existing) return fail(404, { error: 'Randi nem található.' });

		const planData = {
			dateType,
			dateTypeCustom,
			mood,
			budget,
			budgetCurrency,
			preferredDate,
			preferredTimeSlot,
			preferredTimeExact,
			indoorOutdoor,
			food,
			foodCustom,
			weather,
			travelDistance,
			dressCode,
			surpriseLevel,
			notes
		} as DatePlanInput;

		const icsContent = generateCalendarEvent(planData, params.dateId);

		await db
			.update(dates)
			.set({
				title,
				status,
				dateType,
				dateTypeCustom,
				mood,
				preferredDate,
				preferredTimeSlot,
				preferredTimeExact,
				budget,
				budgetCurrency,
				indoorOutdoor,
				food,
				foodCustom,
				weather,
				travelDistance,
				dressCode,
				surpriseLevel,
				notes,
				icsContent,
				updatedAt: new Date()
			})
			.where(eq(dates.id, params.dateId));

		logger.audit({ category: 'Admin', event: 'Date updated by admin', userId: locals.participant!.id, metadata: { dateId: params.dateId } });

		setToastCookie(cookies, 'date_updated');
		throw redirect(302, `/admin/dates/${params.dateId}`);
	}
} satisfies Actions;
