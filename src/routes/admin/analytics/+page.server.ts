import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { participants, couples, dates, memories, files } from '$lib/server/db/schema';
import { sql, count } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'analytics.view');

	const rangeParam = url.searchParams.get('range') ?? '7';
	const range = ['7', '30', '90'].includes(rangeParam) ? rangeParam : '7';

	const [userCount] = await db.select({ value: count() }).from(participants);
	const [coupleCount] = await db.select({ value: count() }).from(couples);
	const [dateCount] = await db.select({ value: count() }).from(dates);
	const [memoryCount] = await db.select({ value: count() }).from(memories);
	const [fileCount] = await db.select({ value: count() }).from(files);

	const registrationTrend = await db
		.select({
			day: sql<string>`to_char(date_trunc('day', ${participants.createdAt}), 'YYYY-MM-DD')`,
			value: count()
		})
		.from(participants)
		.where(sql`${participants.createdAt} >= now() - (${range}::int * interval '1 day')`)
		.groupBy(sql`date_trunc('day', ${participants.createdAt})`)
		.orderBy(sql`date_trunc('day', ${participants.createdAt})`);

	const coupleTrend = await db
		.select({
			day: sql<string>`to_char(date_trunc('day', ${couples.createdAt}), 'YYYY-MM-DD')`,
			value: count()
		})
		.from(couples)
		.where(sql`${couples.createdAt} >= now() - (${range}::int * interval '1 day')`)
		.groupBy(sql`date_trunc('day', ${couples.createdAt})`)
		.orderBy(sql`date_trunc('day', ${couples.createdAt})`);

	return {
		range,
		totals: {
			users: Number(userCount?.value ?? 0),
			couples: Number(coupleCount?.value ?? 0),
			dates: Number(dateCount?.value ?? 0),
			memories: Number(memoryCount?.value ?? 0),
			files: Number(fileCount?.value ?? 0)
		},
		registrationTrend,
		coupleTrend
	};
};
