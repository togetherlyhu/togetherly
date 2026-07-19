import { redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { memories, dates, couples } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const allMemories = await db.select().from(memories).orderBy(desc(memories.createdAt));

	const enriched = await Promise.all(
		allMemories.map(async (m) => {
			const [date] = await db
				.select({ title: dates.title, coupleId: dates.coupleId })
				.from(dates)
				.where(eq(dates.id, m.dateId))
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
			return { ...m, dateTitle: date?.title ?? null, coupleName };
		})
	);

	return { memories: enriched };
};

export const actions = {
	deleteMemory: async ({ request, locals, cookies }) => {
		requireAdmin(locals.isAdmin);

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
