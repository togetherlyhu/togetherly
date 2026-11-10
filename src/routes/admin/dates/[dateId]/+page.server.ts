import { redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { logger } from '$lib/server/services/logging/logger';
import { dates, couples, participants, memories } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'content.view');

	const [date] = await db.select().from(dates).where(eq(dates.id, params.dateId)).limit(1);
	if (!date) throw redirect(302, '/admin/dates');

	const [couple] = await db
		.select({ displayName: couples.displayName, name: couples.name })
		.from(couples)
		.where(eq(couples.id, date.coupleId))
		.limit(1);

	const [creator] = await db
		.select({ name: participants.name })
		.from(participants)
		.where(eq(participants.id, date.createdBy))
		.limit(1);

	const dateMemories = await db
		.select()
		.from(memories)
		.where(eq(memories.dateId, params.dateId))
		.orderBy(desc(memories.createdAt));

	return {
		date,
		coupleName: couple?.displayName || couple?.name || null,
		creatorName: creator?.name ?? null,
		memories: dateMemories
	};
};

export const actions = {
	deleteDate: async ({ locals, params }) => {
		requirePermission(locals, 'content.moderate');

		await db.delete(dates).where(eq(dates.id, params.dateId));

		logger.audit({
			category: 'Admin',
			event: 'Date deleted by admin',
			userId: locals.participant!.id,
			metadata: { dateId: params.dateId }
		});

		throw redirect(302, '/admin/dates');
	}
} satisfies Actions;
