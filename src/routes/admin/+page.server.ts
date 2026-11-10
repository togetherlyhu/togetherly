import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import {
	couples,
	participants,
	dates,
	memories,
	logs,
	verificationCodes
} from '$lib/server/db/schema';
import { count, sql, desc } from 'drizzle-orm';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function safeCount(table: any) {
	try {
		const result = await db.select({ value: count() }).from(table);
		return Number(result[0]?.value ?? 0);
	} catch {
		return 0;
	}
}

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'system.view');

	const coupleCount = await safeCount(couples);
	const participantCount = await safeCount(participants);
	const dateCount = await safeCount(dates);
	const memoryCount = await safeCount(memories);

	let pendingInvitations = 0;
	try {
		const [result] = await db
			.select({ value: count() })
			.from(verificationCodes)
			.where(sql`${verificationCodes.usedAt} IS NULL AND ${verificationCodes.expiresAt} > now()`);
		pendingInvitations = Number(result?.value ?? 0);
	} catch {
		// ignore
	}

	let errorsToday = 0;
	let criticalErrors = 0;
	let warnings = 0;
	let unresolvedErrors = 0;
	let recentLogs: { id: string; event: string; level: string; createdAt: Date }[] = [];

	try {
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		const [errorsTodayResult] = await db
			.select({ value: count() })
			.from(logs)
			.where(
				sql`${logs.timestamp} >= ${today} AND (${logs.level} = 'ERROR' OR ${logs.level} = 'CRITICAL')`
			);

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
			.where(
				sql`(${logs.level} = 'ERROR' OR ${logs.level} = 'CRITICAL') AND ${logs.resolved} = 'false'`
			);

		unresolvedErrors = Number(unresolvedResult?.value ?? 0);

		recentLogs = await db
			.select({ id: logs.id, event: logs.event, level: logs.level, createdAt: logs.createdAt })
			.from(logs)
			.orderBy(sql`${logs.createdAt} DESC`)
			.limit(5);
	} catch {
		// Logging tables may not exist yet
	}

	let recentParticipants: { id: string; name: string; email: string; createdAt: Date }[] = [];
	try {
		recentParticipants = await db
			.select({
				id: participants.id,
				name: participants.name,
				email: participants.email,
				createdAt: participants.createdAt
			})
			.from(participants)
			.orderBy(desc(participants.createdAt))
			.limit(5);
	} catch {
		// ignore
	}

	let recentCouples: {
		id: string;
		name: string | null;
		displayName: string | null;
		createdAt: Date;
	}[] = [];
	try {
		recentCouples = await db
			.select({
				id: couples.id,
				name: couples.name,
				displayName: couples.displayName,
				createdAt: couples.createdAt
			})
			.from(couples)
			.orderBy(desc(couples.createdAt))
			.limit(5);
	} catch {
		// ignore
	}

	let registrationTrend: { day: string; value: number }[] = [];
	try {
		const rows = await db
			.select({
				day: sql<string>`to_char(date_trunc('day', ${participants.createdAt}), 'YYYY-MM-DD')`,
				value: count()
			})
			.from(participants)
			.where(sql`${participants.createdAt} >= now() - interval '7 days'`)
			.groupBy(sql`date_trunc('day', ${participants.createdAt})`)
			.orderBy(sql`date_trunc('day', ${participants.createdAt})`);
		registrationTrend = rows.map((r) => ({ day: r.day, value: Number(r.value) }));
	} catch {
		// ignore
	}

	return {
		stats: {
			couples: coupleCount,
			participants: participantCount,
			dates: dateCount,
			memories: memoryCount,
			pendingInvitations,
			errorsToday,
			criticalErrors,
			warnings,
			unresolvedErrors
		},
		recentLogs,
		recentParticipants,
		recentCouples,
		registrationTrend
	};
};
