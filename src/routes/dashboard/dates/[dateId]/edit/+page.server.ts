import { error, redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, participants } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { setToastCookie } from '$lib/server/services/toast';
import { sendDateChangeNotification } from '$lib/server/services/email';
import { generateCalendarEvent } from '$lib/server/services/calendar';
import type { DatePlanInput } from '$lib/types/datePlan';
import { logger } from '$lib/server/services/logging/logger';
import {
	DATE_TYPE_OPTIONS,
	MOOD_OPTIONS,
	FOOD_OPTIONS,
	WEATHER_OPTIONS,
	TRAVEL_DISTANCE_OPTIONS,
	DRESS_CODE_OPTIONS,
	TIME_SLOT_OPTIONS,
	findOptionLabel
} from '$lib/data/questions';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [date] = await db
		.select()
		.from(dates)
		.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
		.limit(1);

	if (!date) throw error(404, 'Randi nem található.');

	return {
		date: {
			id: date.id,
			title: date.title ?? '',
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
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const title = formData.get('title')?.toString().trim() || 'Randi';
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

		const [existing] = await db
			.select()
			.from(dates)
			.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
			.limit(1);

		if (!existing) return fail(404, { error: 'Randi nem található.' });

		try {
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
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)));

			const coupleParticipants = await db
				.select({ name: participants.name, email: participants.email })
				.from(participants)
				.where(eq(participants.coupleId, locals.couple.id));

			const actorName = locals.participant.name || 'Valaki';
			const recipients = coupleParticipants.map((p) => ({ name: p.name, email: p.email }));
			const coupleName = locals.couple.displayName || locals.couple.name || 'Ti ketten';

		sendDateChangeNotification(
			title,
			'updated',
			actorName,
			recipients,
			params.dateId,
			coupleName
		).catch((e) =>
			logger.error({ category: 'Email', event: 'Failed to send date update notification', error: e })
		);

			logger.audit({ category: 'Date', event: 'Date updated', userId: locals.participant.id, spaceId: locals.couple.id, metadata: { dateId: params.dateId } });
		} catch (e) {
			logger.error({ category: 'Date', event: 'Failed to update date', error: e });
			return fail(500, { error: 'Nem sikerült frissíteni a randit.' });
		}

		setToastCookie(cookies, 'date_updated');
		throw redirect(302, `/dashboard/dates/${params.dateId}`);
	}
} satisfies Actions;
