import { db } from '$lib/server/db';
import { logs, participants, couples } from '$lib/server/db/schema';
import { eq, desc, and, or, ilike, sql, type SQL } from 'drizzle-orm';

export interface LogFilters {
	level?: string;
	category?: string;
	source?: string;
	userId?: string;
	spaceId?: string;
	resolved?: string;
	route?: string;
	search?: string;
	cursor?: string;
	limit?: number;
}

export interface LogRow {
	id: string;
	timestamp: Date;
	level: string;
	category: string;
	source: string;
	event: string;
	message: string | null;
	userId: string | null;
	spaceId: string | null;
	requestId: string | null;
	sessionId: string | null;
	ip: string | null;
	userAgent: string | null;
	route: string | null;
	method: string | null;
	stackTrace: string | null;
	metadata: Record<string, unknown> | null;
	resolved: string;
	resolvedBy: string | null;
	createdAt: Date;
	userName: string | null;
	userEmail: string | null;
	spaceName: string | null;
}

export async function queryLogs(filters: LogFilters): Promise<{
	logs: LogRow[];
	hasMore: boolean;
	nextCursor: string | null;
}> {
	const limit = filters.limit ?? 50;
	const conditions: SQL[] = [];

	if (filters.level) {
		conditions.push(eq(logs.level, filters.level));
	}
	if (filters.category) {
		conditions.push(eq(logs.category, filters.category));
	}
	if (filters.source) {
		conditions.push(eq(logs.source, filters.source));
	}
	if (filters.userId) {
		conditions.push(eq(logs.userId, filters.userId));
	}
	if (filters.spaceId) {
		conditions.push(eq(logs.spaceId, filters.spaceId));
	}
	if (filters.resolved) {
		conditions.push(eq(logs.resolved, filters.resolved));
	}
	if (filters.route) {
		conditions.push(ilike(logs.route, `%${filters.route}%`));
	}
	if (filters.search) {
		conditions.push(
			or(
				ilike(logs.event, `%${filters.search}%`),
				ilike(logs.message, `%${filters.search}%`),
				ilike(logs.category, `%${filters.search}%`)
			)!
		);
	}
	if (filters.cursor) {
		conditions.push(
			sql`${logs.createdAt} < (SELECT created_at FROM logs WHERE id = ${filters.cursor})`
		);
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const rows = await db
		.select({
			id: logs.id,
			timestamp: logs.timestamp,
			level: logs.level,
			category: logs.category,
			source: logs.source,
			event: logs.event,
			message: logs.message,
			userId: logs.userId,
			spaceId: logs.spaceId,
			requestId: logs.requestId,
			sessionId: logs.sessionId,
			ip: logs.ip,
			userAgent: logs.userAgent,
			route: logs.route,
			method: logs.method,
			stackTrace: logs.stackTrace,
			metadata: logs.metadata,
			resolved: logs.resolved,
			resolvedBy: logs.resolvedBy,
			createdAt: logs.createdAt,
			userName: participants.name,
			userEmail: participants.email,
			spaceName: couples.displayName
		})
		.from(logs)
		.leftJoin(participants, eq(logs.userId, participants.id))
		.leftJoin(couples, eq(logs.spaceId, couples.id))
		.where(whereClause)
		.orderBy(desc(logs.createdAt))
		.limit(limit + 1);

	const hasMore = rows.length > limit;
	const items = hasMore ? rows.slice(0, limit) : rows;
	const nextCursor = hasMore ? (items[items.length - 1]?.id ?? null) : null;

	return { logs: items as LogRow[], hasMore, nextCursor };
}

export async function getLogById(logId: string): Promise<LogRow | null> {
	const [row] = await db
		.select({
			id: logs.id,
			timestamp: logs.timestamp,
			level: logs.level,
			category: logs.category,
			source: logs.source,
			event: logs.event,
			message: logs.message,
			userId: logs.userId,
			spaceId: logs.spaceId,
			requestId: logs.requestId,
			sessionId: logs.sessionId,
			ip: logs.ip,
			userAgent: logs.userAgent,
			route: logs.route,
			method: logs.method,
			stackTrace: logs.stackTrace,
			metadata: logs.metadata,
			resolved: logs.resolved,
			resolvedBy: logs.resolvedBy,
			createdAt: logs.createdAt,
			userName: participants.name,
			userEmail: participants.email,
			spaceName: couples.displayName
		})
		.from(logs)
		.leftJoin(participants, eq(logs.userId, participants.id))
		.leftJoin(couples, eq(logs.spaceId, couples.id))
		.where(eq(logs.id, logId))
		.limit(1);

	return (row as LogRow) ?? null;
}

export async function getRelatedLogs(requestId: string, excludeId: string): Promise<LogRow[]> {
	const rows = await db
		.select({
			id: logs.id,
			timestamp: logs.timestamp,
			level: logs.level,
			category: logs.category,
			source: logs.source,
			event: logs.event,
			message: logs.message,
			userId: logs.userId,
			spaceId: logs.spaceId,
			requestId: logs.requestId,
			sessionId: logs.sessionId,
			ip: logs.ip,
			userAgent: logs.userAgent,
			route: logs.route,
			method: logs.method,
			stackTrace: logs.stackTrace,
			metadata: logs.metadata,
			resolved: logs.resolved,
			resolvedBy: logs.resolvedBy,
			createdAt: logs.createdAt,
			userName: participants.name,
			userEmail: participants.email,
			spaceName: couples.displayName
		})
		.from(logs)
		.leftJoin(participants, eq(logs.userId, participants.id))
		.leftJoin(couples, eq(logs.spaceId, couples.id))
		.where(and(eq(logs.requestId, requestId), sql`${logs.id} != ${excludeId}`))
		.orderBy(desc(logs.createdAt))
		.limit(10);

	return rows as LogRow[];
}
