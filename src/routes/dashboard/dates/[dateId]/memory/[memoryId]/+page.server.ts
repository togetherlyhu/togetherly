import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, memories } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { logger } from '$lib/server/services/logging/logger';
import { setToastCookie } from '$lib/server/services/toast';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [date] = await db
		.select({ id: dates.id, title: dates.title })
		.from(dates)
		.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
		.limit(1);

	if (!date) throw redirect(302, '/dashboard');

	const [memory] = await db
		.select()
		.from(memories)
		.where(and(eq(memories.id, params.memoryId), eq(memories.dateId, date.id)))
		.limit(1);

	if (!memory) throw redirect(302, `/dashboard/dates/${date.id}`);

	return {
		dateId: date.id,
		dateTitle: date.title,
		memory
	};
};

export const actions = {
	default: async ({ request, params, locals, cookies }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const rating = formData.get('rating')?.toString();
		const favoriteMoment = formData.get('favoriteMoment')?.toString().trim();
		const notes = formData.get('notes')?.toString().trim();

		if (!favoriteMoment) {
			return fail(400, { error: 'Kérjük, add meg a kedvenc pillanatot.' });
		}

		const ratingNum = rating ? parseInt(rating, 10) : null;
		if (ratingNum !== null && (ratingNum < 1 || ratingNum > 5)) {
			return fail(400, { error: 'Érvénytelen értékelés.' });
		}

		try {
			const [date] = await db
				.select({ id: dates.id })
				.from(dates)
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
				.limit(1);

			if (!date) return fail(404, { error: 'Randi nem található.' });

			const [existing] = await db
				.select({ id: memories.id })
				.from(memories)
				.where(and(eq(memories.id, params.memoryId), eq(memories.dateId, date.id)))
				.limit(1);

			if (!existing) return fail(404, { error: 'Emlék nem található.' });

			await db
				.update(memories)
				.set({
					rating: ratingNum,
					favoriteMoment,
					notes: notes || null
				})
				.where(eq(memories.id, existing.id));

			logger.info({
				category: 'Memory',
				event: 'Memory updated',
				metadata: { memoryId: existing.id, dateId: date.id }
			});
		} catch (e) {
			logger.error({ category: 'Memory', event: 'Failed to update memory', error: e });
			return fail(500, { error: 'Valami hiba történt. Kérjük, próbáld újra.' });
		}

		setToastCookie(cookies, 'memory_updated');
		throw redirect(303, `/dashboard/dates/${params.dateId}`);
	}
} satisfies Actions;
