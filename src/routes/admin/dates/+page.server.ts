import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { dates, couples, participants } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const allDates = await db
		.select({
			id: dates.id,
			title: dates.title,
			status: dates.status,
			preferredDate: dates.preferredDate,
			createdAt: dates.createdAt,
			coupleId: dates.coupleId,
			createdBy: dates.createdBy
		})
		.from(dates)
		.orderBy(desc(dates.createdAt));

	const enriched = await Promise.all(
		allDates.map(async (d) => {
			const [couple] = await db
				.select({ displayName: couples.displayName, name: couples.name })
				.from(couples)
				.where(eq(couples.id, d.coupleId))
				.limit(1);
			const [creator] = await db
				.select({ name: participants.name })
				.from(participants)
				.where(eq(participants.id, d.createdBy))
				.limit(1);
			return {
				...d,
				coupleName: couple?.displayName || couple?.name || null,
				creatorName: creator?.name ?? null
			};
		})
	);

	return { dates: enriched };
};
