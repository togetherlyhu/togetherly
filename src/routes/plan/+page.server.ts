import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { validateDatePlanInput } from '$lib/utils/validation';
import { db } from '$lib/server/db';
import { dates, participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import {
	sendDateCreatedConfirmation,
	sendDatePlannedNotification
} from '$lib/server/services/email';
import { generateCalendarEvent } from '$lib/server/services/calendar';
import { findOptionLabel, DATE_TYPE_OPTIONS } from '$lib/data/questions';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.participant) throw redirect(302, '/auth');
	if (!locals.couple) throw redirect(302, '/create');

	return {};
};

function generateTitle(
	dateType: string,
	dateTypeCustom: string | null,
	customTitle?: string
): string {
	if (customTitle?.trim()) return customTitle.trim();
	if (dateType === 'custom' && dateTypeCustom) return dateTypeCustom;
	const label = findOptionLabel(DATE_TYPE_OPTIONS, dateType);
	return label !== '—' ? label : 'Randi';
}

export const actions = {
	submit: async ({ request, locals }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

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

		const todayStr = new Date().toISOString().slice(0, 10);
		if (planData.preferredDate < todayStr) {
			return fail(400, {
				errors: [{ field: 'preferredDate', message: 'Nem lehet múltbéli dátumot választani.' }]
			});
		}
		const icsContent = generateCalendarEvent(planData, planId);
		const title = generateTitle(planData.dateType, planData.dateTypeCustom, planData.title);

		// Look up couple participants for email recipients
		const coupleParticipants = await db
			.select({ name: participants.name, email: participants.email })
			.from(participants)
			.where(eq(participants.coupleId, locals.couple.id));

		const recipients = coupleParticipants.map((p) => ({
			name: p.name || 'Valaki',
			email: p.email
		}));
		const coupleName = locals.couple.displayName || locals.couple.name || 'Ti ketten';
		const senderName = locals.participant.name || 'Valaki';

		const creator = recipients.find((r) => r.email === locals.participant!.email);
		const partner = recipients.filter((r) => r.email !== locals.participant!.email);

		try {
			const emailPromises: Promise<void>[] = [];

			if (creator) {
				emailPromises.push(sendDateCreatedConfirmation(planData, planId, creator, coupleName));
			}

			for (const p of partner) {
				emailPromises.push(
					sendDatePlannedNotification(planData, planId, p, coupleName, senderName)
				);
			}

			await Promise.all(emailPromises);
		} catch (err) {
			logger.error({ category: 'Email', event: 'Failed to send date plan email', error: err });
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
			await db.insert(dates).values({
				id: planId,
				coupleId: locals.couple.id,
				createdBy: locals.participant.id,
				title,
				status: 'planned',
				dateType: planData.dateType,
				dateTypeCustom: planData.dateTypeCustom,
				mood: planData.mood,
				budget: planData.budget,
				budgetCurrency: planData.budgetCurrency,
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
				icsContent
			});
		} catch (err) {
			logger.error({ category: 'Date', event: 'Failed to insert date into database', error: err });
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

		logger.audit({
			category: 'Date',
			event: 'Date created',
			userId: locals.participant.id,
			spaceId: locals.couple.id,
			metadata: { dateId: planId, title }
		});

		throw redirect(303, `/plan/success?planId=${planId}`);
	}
} satisfies Actions;
