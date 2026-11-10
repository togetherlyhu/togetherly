import { redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { db } from '$lib/server/db';
import { memories, dates, couples, photos } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'content.view');

	const [memory] = await db
		.select()
		.from(memories)
		.where(eq(memories.id, params.memoryId))
		.limit(1);
	if (!memory) throw redirect(302, '/admin/memories');

	const [date] = await db
		.select({ title: dates.title, coupleId: dates.coupleId })
		.from(dates)
		.where(eq(dates.id, memory.dateId))
		.limit(1);

	let coupleName = null;
	if (date?.coupleId) {
		const [couple] = await db
			.select({ displayName: couples.displayName, name: couples.name })
			.from(couples)
			.where(eq(couples.id, date.coupleId))
			.limit(1);
		coupleName = couple?.displayName || couple?.name || null;
	}

	const rawPhotos = await db.select().from(photos).where(eq(photos.memoryId, params.memoryId));
	const { getPublicUrl } = await import('$lib/server/services/r2');
	const memoryPhotos = rawPhotos.map((p) => ({ ...p, storageUrl: getPublicUrl(p.storageUrl) }));

	return {
		memory,
		dateId: memory.dateId,
		dateTitle: date?.title ?? null,
		coupleId: date?.coupleId ?? null,
		coupleName,
		photos: memoryPhotos
	};
};

export const actions = {
	update: async ({ request, locals, params, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const formData = await request.formData();
		const rating = formData.get('rating')?.toString();
		const notes = formData.get('notes')?.toString() ?? null;
		const favoriteMoment = formData.get('favoriteMoment')?.toString() ?? null;

		const ratingNum = rating ? Math.min(5, Math.max(1, parseInt(rating, 10))) : null;

		await db
			.update(memories)
			.set({ rating: ratingNum, notes, favoriteMoment })
			.where(eq(memories.id, params.memoryId));

		setToastCookie(cookies, 'memory_updated');
		throw redirect(302, `/admin/memories/${params.memoryId}`);
	},

	deleteMemory: async ({ locals, params, cookies }) => {
		requirePermission(locals, 'content.moderate');

		await db.delete(memories).where(eq(memories.id, params.memoryId));
		setToastCookie(cookies, 'memory_deleted');
		throw redirect(302, '/admin/memories');
	}
} satisfies Actions;
