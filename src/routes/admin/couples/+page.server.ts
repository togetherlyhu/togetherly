import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { couples, participants, dates } from '$lib/server/db/schema';
import { desc, eq, count } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const allCouples = await db
		.select({
			id: couples.id,
			name: couples.name,
			displayName: couples.displayName,
			createdAt: couples.createdAt,
			updatedAt: couples.updatedAt
		})
		.from(couples)
		.orderBy(desc(couples.createdAt));

	const enriched = await Promise.all(
		allCouples.map(async (c) => {
			const [pCount] = await db
				.select({ value: count() })
				.from(participants)
				.where(eq(participants.coupleId, c.id));
			const [dCount] = await db
				.select({ value: count() })
				.from(dates)
				.where(eq(dates.coupleId, c.id));
			return {
				...c,
				participantCount: pCount?.value ?? 0,
				dateCount: dCount?.value ?? 0
			};
		})
	);

	return { couples: enriched };
};
