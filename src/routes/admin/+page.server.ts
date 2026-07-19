import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { couples, participants, dates, memories, logs } from '$lib/server/db/schema';
import { count, eq, sql, type Table } from 'drizzle-orm';

async function safeCount(table: Table) {
	try {
		const result = await db.select({ value: count() }).from(table);
		return Number(result[0]?.value ?? 0);
	} catch {
		return 0;
	}
}

export const load: PageServerLoad = async ({ locals }) => {
	requireAdmin(locals.isAdmin);

	const coupleCount = await safeCount(couples);
	const participantCount = await safeCount(participants);
	const dateCount = await safeCount(dates);
	const memoryCount = await safeCount(memories);

	let errorsToday = 0;
	let criticalErrors = 0;
	let warnings = 0;
	let unresolvedErrors = 0;
	let recentLogs: { event: string; level: string; createdAt: Date }[] = [];

	try {
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		const [errorsTodayResult] = await db
			.select({ value: count() })
			.from(logs)
			.where(sql`${logs.timestamp} >= ${today} AND (${logs.level} = 'ERROR' OR ${logs.level} = 'CRITICAL')`);

		errorsToday = Number(errorsTodayResult?.value ?? 0);

		const [criticalResult] = await db
			.select({ value: count() })
			.from(logs)
			.where(sql`${logs.timestamp} >= ${today} AND ${logs.level} = 'CRITICAL'`);

		criticalErrors = Number(criticalResult?.value ?? 0);

		const [warningsResult] = await db
			.select({ value: count() })
			.from(logs)
			.where(sql`${logs.timestamp} >= ${today} AND ${logs.level} = 'WARNING'`);

		warnings = Number(warningsResult?.value ?? 0);

		const [unresolvedResult] = await db
			.select({ value: count() })
			.from(logs)
			.where(sql`(${logs.level} = 'ERROR' OR ${logs.level} = 'CRITICAL') AND ${logs.resolved} = 'false'`);

		unresolvedErrors = Number(unresolvedResult?.value ?? 0);

		recentLogs = await db
			.select({ event: logs.event, level: logs.level, createdAt: logs.createdAt })
			.from(logs)
			.orderBy(sql`${logs.createdAt} DESC`)
			.limit(5);
	} catch {
		// Logging tables may not exist yet
	}

	return {
		stats: {
			couples: coupleCount,
			participants: participantCount,
			dates: dateCount,
			memories: memoryCount,
			errorsToday,
			criticalErrors,
			warnings,
			unresolvedErrors
		},
		recentLogs
	};
};
