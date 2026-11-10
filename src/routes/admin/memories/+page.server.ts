import { redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { memories, dates, couples } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.view');

	const enriched = await db
		.select({
			id: memories.id,
			dateId: memories.dateId,
			rating: memories.rating,
			notes: memories.notes,
			favoriteMoment: memories.favoriteMoment,
			createdAt: memories.createdAt,
			dateTitle: dates.title,
			coupleId: dates.coupleId,
			coupleName: couples.displayName,
			coupleFallbackName: couples.name
		})
		.from(memories)
		.leftJoin(dates, eq(memories.dateId, dates.id))
		.leftJoin(couples, eq(dates.coupleId, couples.id))
		.orderBy(desc(memories.createdAt));

	const memoriesWithNames = enriched.map((m) => ({
		id: m.id,
		dateId: m.dateId,
		rating: m.rating,
		notes: m.notes,
		favoriteMoment: m.favoriteMoment,
		createdAt: m.createdAt,
		dateTitle: m.dateTitle ?? null,
		coupleName: m.coupleName || m.coupleFallbackName || null
	}));

	return { memories: memoriesWithNames };
};

export const actions = {
	deleteMemory: async ({ request, locals, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const formData = await request.formData();
		const memoryId = formData.get('memoryId')?.toString();
		if (!memoryId) return;

		await db.delete(memories).where(eq(memories.id, memoryId));

		logger.audit({
			category: 'Admin',
			event: 'Memory deleted by admin',
			userId: locals.participant!.id,
			metadata: { memoryId }
		});

		setToastCookie(cookies, 'memory_deleted');
		throw redirect(302, '/admin/memories');
	}
} satisfies Actions;
