import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { validateDatePlanInput } from '$lib/utils/validation';
import { db } from '$lib/server/db';
import { datePlans } from '$lib/server/db/schema';
import { sendDatePlanEmail } from '$lib/server/services/email';
import { generateCalendarEvent } from '$lib/server/services/calendar';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ cookies }) => {
	const verified = cookies.get('kb_verified') === '1';
	return { verified };
};

export const actions = {
	submit: async ({ request }) => {
		const formData = await request.formData();
		const raw: Record<string, FormDataEntryValue | null> = {};
		for (const [key, value] of formData.entries()) {
			raw[key] = value;
		}

		const result = validateDatePlanInput(raw);

		if (!result.success) {
			return fail(400, { errors: result.errors });
		}

		const planData = result.data;
		const planId = crypto.randomUUID();
		const icsContent = generateCalendarEvent(planData, planId);

		try {
			await sendDatePlanEmail(planData, planId);
		} catch (err) {
			logger.error(
				'Failed to send date plan email',
				err instanceof Error ? { error: err.message } : undefined
			);
			return fail(500, {
				errors: [
					{
						field: 'email',
						message: 'Valami hiba történt az email küldése közben. Kérjük, próbáld újra.'
					}
				]
			});
		}

		try {
			await db.insert(datePlans).values({
				id: planId,
				dateType: planData.dateType,
				dateTypeCustom: planData.dateTypeCustom,
				mood: planData.mood,
				budget: planData.budget,
				preferredDate: planData.preferredDate,
				preferredTimeSlot: planData.preferredTimeSlot,
				preferredTimeExact: planData.preferredTimeExact,
				indoorOutdoor: planData.indoorOutdoor,
				food: planData.food,
				foodCustom: planData.foodCustom,
				weather: planData.weather,
				travelDistance: planData.travelDistance,
				dressCode: planData.dressCode,
				surpriseLevel: planData.surpriseLevel,
				notes: planData.notes,
				icsContent,
				emailSentAt: new Date()
			});
		} catch (err) {
			logger.error(
				'Failed to insert date plan into database',
				err instanceof Error ? { error: err.message } : undefined
			);
			return fail(500, {
				errors: [
					{
						field: 'database',
						message:
							'Az email elment, de a tervet nem sikerült elmenteni. Jelezd nekünk, és segítünk!'
					}
				]
			});
		}

		throw redirect(303, `/plan/success?planId=${planId}`);
	}
} satisfies Actions;
