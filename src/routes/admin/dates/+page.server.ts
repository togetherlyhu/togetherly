import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { dates, couples, participants } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.view');

	const enriched = await db
		.select({
			id: dates.id,
			title: dates.title,
			status: dates.status,
			preferredDate: dates.preferredDate,
			createdAt: dates.createdAt,
			coupleId: dates.coupleId,
			createdBy: dates.createdBy,
			coupleName: couples.displayName,
			coupleFallbackName: couples.name,
			creatorName: participants.name
		})
		.from(dates)
		.leftJoin(couples, eq(dates.coupleId, couples.id))
		.leftJoin(participants, eq(dates.createdBy, participants.id))
		.orderBy(desc(dates.createdAt));

	const datesWithNames = enriched.map((d) => ({
		id: d.id,
		title: d.title,
		status: d.status,
		preferredDate: d.preferredDate,
		createdAt: d.createdAt,
		coupleId: d.coupleId,
		createdBy: d.createdBy,
		coupleName: d.coupleName || d.coupleFallbackName || null,
		creatorName: d.creatorName ?? null
	}));

	return { dates: datesWithNames };
};
