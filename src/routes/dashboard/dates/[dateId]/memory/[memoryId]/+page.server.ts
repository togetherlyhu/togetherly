import { redirect, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates, memories, photos, files } from '$lib/server/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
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

	const memoryPhotos = await db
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
		.where(eq(photos.memoryId, memory.id))
		.orderBy(photos.sortOrder);

	const { getPublicUrl } = await import('$lib/server/services/r2');

	return {
		dateId: date.id,
		dateTitle: date.title,
		memory,
		photos: memoryPhotos.map((p) => ({
			...p,
			storageUrl: getPublicUrl(p.storageUrl)
		}))
	};
};

export const actions = {
	update: async ({ request, params, locals, cookies }) => {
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

			const fileIdsRaw = formData.getAll('fileIds');
			const fileIds = fileIdsRaw
				.map((v) => v?.toString())
				.filter((v): v is string => !!v && v.length > 0);

			const photoOrderRaw = formData.get('photoOrder')?.toString();
			const photoOrder = photoOrderRaw
				? photoOrderRaw.split(',').map((v) => v.trim()).filter(Boolean)
				: null;

			// Reorder existing photos if an order was provided.
			if (photoOrder && photoOrder.length > 0) {
				for (let i = 0; i < photoOrder.length; i++) {
					await db
						.update(photos)
						.set({ sortOrder: i })
						.where(and(eq(photos.id, photoOrder[i]), eq(photos.memoryId, existing.id)));
				}
			}

			if (fileIds.length > 0) {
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
					const existingPhotos = await db
						.select({ id: photos.id })
						.from(photos)
						.where(eq(photos.memoryId, existing.id));
					const maxOrder = photoOrder ? photoOrder.length : existingPhotos.length;

					await db.insert(photos).values(
						validFiles.map((f, i) => ({
							memoryId: existing.id,
							storageUrl: f.storedKey,
							fileId: f.id,
							sortOrder: maxOrder + i
						}))
					);
				}
			}

			logger.info({
				category: 'Memory',
				event: 'Memory updated',
				metadata: { memoryId: existing.id, dateId: date.id, newPhotos: fileIds.length }
			});
		} catch (e) {
			logger.error({ category: 'Memory', event: 'Failed to update memory', error: e });
			return fail(500, { error: 'Valami hiba történt. Kérjük, próbáld újra.' });
		}

		setToastCookie(cookies, 'memory_updated');
		throw redirect(303, `/dashboard/dates/${params.dateId}`);
	},

	deletePhoto: async ({ request, params, locals }) => {
		if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

		const formData = await request.formData();
		const photoId = formData.get('photoId')?.toString();
		if (!photoId) return fail(400, { error: 'Hiányzó fotó azonosító.' });

		try {
			const [date] = await db
				.select({ id: dates.id })
				.from(dates)
				.where(and(eq(dates.id, params.dateId), eq(dates.coupleId, locals.couple.id)))
				.limit(1);

			if (!date) return fail(404, { error: 'Randi nem található.' });

			const [photo] = await db
				.select({ id: photos.id, fileId: photos.fileId })
				.from(photos)
				.innerJoin(memories, eq(photos.memoryId, memories.id))
				.where(and(eq(photos.id, photoId), eq(memories.dateId, date.id)))
				.limit(1);

			if (!photo) return fail(404, { error: 'Fotó nem található.' });

			await db.delete(photos).where(eq(photos.id, photoId));

			if (photo.fileId) {
				const { softDeleteFile } = await import('$lib/server/services/upload');
				await softDeleteFile(locals.couple.id, photo.fileId, locals.participant.id);
			}

			logger.info({
				category: 'Memory',
				event: 'Photo deleted from memory',
				metadata: { photoId, memoryId: params.memoryId }
			});
		} catch (e) {
			logger.error({ category: 'Memory', event: 'Failed to delete photo', error: e });
			return fail(500, { error: 'Nem sikerült törölni a fotót.' });
		}

		return { success: true };
	}
} satisfies Actions;
