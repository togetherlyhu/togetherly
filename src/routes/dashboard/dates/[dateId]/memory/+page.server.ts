import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, memories, photos, files } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { logger } from '$lib/server/services/logging/logger';
import { config } from '$lib/server/config/env';
import { setToastCookie } from '$lib/server/services/toast';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const [date] = await db
		.select({ id: dates.id, title: dates.title })
		.from(dates)
		.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
		.limit(1);

	if (!date) throw redirect(302, '/dashboard');

	return {
		dateId: date.id,
		dateTitle: date.title
	};
};

export const actions = {
	submit: async ({ request, params, locals, cookies }) => {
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
			// Verify the date belongs to this couple
			const [date] = await db
				.select({ id: dates.id })
				.from(dates)
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
				.limit(1);

			if (!date) {
				return fail(404, { error: 'Randi nem található.' });
			}

			const maxPerDate = config.memories.maxPerDate;
			if (maxPerDate > 0) {
				const existing = await db
					.select({ id: memories.id })
					.from(memories)
					.where(eq(memories.dateId, date.id));

				if (existing.length >= maxPerDate) {
					return fail(400, {
						error: `Maximum ${maxPerDate} emlék lehet randinként.`
					});
				}
			}

			const [memory] = await db
				.insert(memories)
				.values({
					dateId: date.id,
					rating: ratingNum,
					favoriteMoment,
					notes: notes || null
				})
				.returning();

			const fileIdsRaw = formData.getAll('fileIds');
			const fileIds = fileIdsRaw
				.map((v) => v?.toString())
				.filter((v): v is string => !!v && v.length > 0);

			if (fileIds.length > 0 && memory) {
				const validFiles = await db
					.select({ id: files.id, storedKey: files.storedKey })
					.from(files)
					.where(
						and(
							inArray(files.id, fileIds),
							eq(files.coupleId, locals.couple.id),
							eq(files.uploadStatus, 'completed')
						)
					);

				if (validFiles.length > 0) {
					await db.insert(photos).values(
						validFiles.map((f, i) => ({
							memoryId: memory.id,
							storageUrl: f.storedKey,
							fileId: f.id,
							sortOrder: i
						}))
					);
				}
			}

			logger.info({
				category: 'Memory',
				event: 'Memory created',
				metadata: { dateId: date.id, photoCount: fileIds.length }
			});
		} catch (e) {
			logger.error({ category: 'Memory', event: 'Failed to create memory', error: e });
			return fail(500, { error: 'Valami hiba történt. Kérjük, próbáld újra.' });
		}

		setToastCookie(cookies, 'memory_created');
		throw redirect(303, `/dashboard/dates/${params.dateId}`);
	}
} satisfies Actions;
