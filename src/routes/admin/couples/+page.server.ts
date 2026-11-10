import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { couples, participants, dates } from '$lib/server/db/schema';
import { desc, count, inArray, or, and, ilike } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'couples.view');

	const search = url.searchParams.get('search') ?? '';
	const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
	const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get('pageSize') ?? '25')));

	const conditions = [];
	if (search) {
		conditions.push(
			or(ilike(couples.name, `%${search}%`), ilike(couples.displayName, `%${search}%`))
		);
	}
	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const [totalResult] = await db.select({ value: count() }).from(couples).where(whereClause);
	const total = Number(totalResult?.value ?? 0);
	const totalPages = Math.max(1, Math.ceil(total / pageSize));
	const safePage = Math.min(page, totalPages);

	const allCouples = await db
		.select({
			id: couples.id,
			name: couples.name,
			displayName: couples.displayName,
			createdAt: couples.createdAt,
			updatedAt: couples.updatedAt
		})
		.from(couples)
		.where(whereClause)
		.orderBy(desc(couples.createdAt))
		.limit(pageSize)
		.offset((safePage - 1) * pageSize);

	const coupleIds = allCouples.map((c) => c.id);

	const participantCounts = coupleIds.length
		? await db
				.select({ coupleId: participants.coupleId, value: count() })
				.from(participants)
				.where(inArray(participants.coupleId, coupleIds))
				.groupBy(participants.coupleId)
		: [];
	const dateCounts = coupleIds.length
		? await db
				.select({ coupleId: dates.coupleId, value: count() })
				.from(dates)
				.where(inArray(dates.coupleId, coupleIds))
				.groupBy(dates.coupleId)
		: [];

	const participantCountMap = new Map(
		participantCounts.map((row) => [row.coupleId, Number(row.value)])
	);
	const dateCountMap = new Map(dateCounts.map((row) => [row.coupleId, Number(row.value)]));

	const enriched = allCouples.map((c) => ({
		...c,
		participantCount: participantCountMap.get(c.id) ?? 0,
		dateCount: dateCountMap.get(c.id) ?? 0
	}));

	return {
		couples: enriched,
		pagination: { page: safePage, pageSize, total, totalPages },
		filters: { search }
	};
};
