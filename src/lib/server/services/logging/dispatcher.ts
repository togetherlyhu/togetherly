import { db } from '$lib/server/db';
import { logs, adminNotifications } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { CreateLogInput, LogContext, SSEEvent } from './types';
import { sanitize, sanitizeError } from './sanitizer';

// ─── SSE Broadcasting ──────────────────────────────────────────────────────

type SSEListener = (event: SSEEvent) => void;

const sseListeners = new Set<SSEListener>();

export function addSSEListener(listener: SSEListener): () => void {
	sseListeners.add(listener);
	return () => sseListeners.delete(listener);
}

export function broadcastSSE(event: SSEEvent): void {
	for (const listener of sseListeners) {
		try {
			listener(event);
		} catch {
			// Listener error — remove it
			sseListeners.delete(listener);
		}
	}
}

// ─── Batch Buffer ──────────────────────────────────────────────────────────

interface PendingLog {
	input: CreateLogInput;
	resolved: string;
	resolvedBy: string | null;
}

const pendingBuffer: PendingLog[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const BATCH_SIZE = 10;
const BATCH_INTERVAL_MS = 1000;

function scheduleFlush(): void {
	if (flushTimer) return;
	flushTimer = setTimeout(() => {
		flushTimer = null;
		flushBuffer();
	}, BATCH_INTERVAL_MS);
}

async function flushBuffer(): Promise<void> {
	if (pendingBuffer.length === 0) return;

	const batch = pendingBuffer.splice(0, BATCH_SIZE);

	try {
		const rows = batch.map((item) => buildRow(item.input, item.resolved, item.resolvedBy));
		await db.insert(logs).values(rows);

		for (const item of batch) {
			const level = item.input.level;
			if (level === 'ERROR' || level === 'CRITICAL') {
				await createNotificationForLog(item.input);
			}

			broadcastSSE({
				type: 'log',
				payload: {
					level,
					category: item.input.category,
					event: item.input.event,
					message: item.input.message
				}
			});
		}
	} catch (err) {
		console.error('[Logger] Failed to flush log buffer', err);
	}

	if (pendingBuffer.length > 0) {
		scheduleFlush();
	}
}

function buildRow(
	input: CreateLogInput,
	resolved: string,
	resolvedBy: string | null
): {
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
} {
	let stackTrace = input.stackTrace ?? null;
	let errorMessage = input.message ?? null;

	if (input.error) {
		const sanitized = sanitizeError(input.error);
		if (!stackTrace && sanitized.stack) stackTrace = sanitized.stack;
		if (!errorMessage) errorMessage = sanitized.message;
	}

	const metadata =
		input.metadata && Object.keys(input.metadata).length > 0 ? sanitize(input.metadata) : null;

	return {
		timestamp: new Date(),
		level: input.level,
		category: input.category,
		source: input.source ?? 'server',
		event: input.event,
		message: errorMessage,
		userId: input.context?.userId ?? null,
		spaceId: input.context?.spaceId ?? null,
		requestId: input.context?.requestId ?? null,
		sessionId: input.context?.sessionId ?? null,
		ip: input.context?.ip ?? null,
		userAgent: input.context?.userAgent ?? null,
		route: input.context?.route ?? null,
		method: input.context?.method ?? null,
		stackTrace,
		metadata,
		resolved,
		resolvedBy
	};
}

// ─── Notification Creation ─────────────────────────────────────────────────

async function createNotificationForLog(input: CreateLogInput): Promise<void> {
	try {
		const notificationType = input.level === 'CRITICAL' ? 'critical' : 'error';

		const [inserted] = await db
			.insert(adminNotifications)
			.values({
				type: notificationType,
				title: `${input.level} — ${input.category}`,
				message: input.message ?? input.event,
				severity: input.level,
				userId: input.context?.userId ?? null,
				spaceId: input.context?.spaceId ?? null,
				route: input.context?.route ?? null
			})
			.returning({ id: adminNotifications.id });

		broadcastSSE({
			type: 'notification',
			payload: {
				id: inserted?.id,
				type: notificationType,
				title: `${input.level} — ${input.category}`,
				message: input.message ?? input.event,
				severity: input.level,
				route: input.context?.route ?? null,
				createdAt: new Date().toISOString()
			}
		});

		if (input.level === 'CRITICAL') {
			broadcastSSE({
				type: 'log',
				payload: {
					level: 'CRITICAL',
					category: input.category,
					event: input.event,
					message: `KRITIKUS HIBA: ${input.message ?? input.event}`
				}
			});
		}
	} catch (err) {
		console.error('[Logger] Failed to create notification', err);
	}
}

// ─── Public API ────────────────────────────────────────────────────────────

export function persistLog(input: CreateLogInput, context?: LogContext): void {
	const merged = {
		...input,
		context: { ...input.context, ...context }
	};

	pendingBuffer.push({
		input: merged,
		resolved: 'false',
		resolvedBy: null
	});

	if (pendingBuffer.length >= BATCH_SIZE) {
		flushBuffer();
	} else {
		scheduleFlush();
	}
}

// ─── Query Helpers ─────────────────────────────────────────────────────────

export async function resolveLog(logId: string, resolvedBy: string): Promise<void> {
	await db.update(logs).set({ resolved: 'true', resolvedBy }).where(eq(logs.id, logId));

	broadcastSSE({ type: 'log_resolved', payload: { logId } });
}

export async function markNotificationRead(notificationId: string): Promise<void> {
	await db
		.update(adminNotifications)
		.set({ read: 'true', readAt: new Date() })
		.where(eq(adminNotifications.id, notificationId));

	broadcastSSE({
		type: 'notification_read',
		payload: { notificationId }
	});
}

export async function markAllNotificationsRead(): Promise<void> {
	await db
		.update(adminNotifications)
		.set({ read: 'true', readAt: new Date() })
		.where(eq(adminNotifications.read, 'false'));

	broadcastSSE({
		type: 'notification_read_all',
		payload: {}
	});
}

export async function deleteNotification(
	notificationId: string
): Promise<{ deleted: boolean; wasUnread: boolean }> {
	const [deleted] = await db
		.delete(adminNotifications)
		.where(eq(adminNotifications.id, notificationId))
		.returning({ read: adminNotifications.read });

	if (!deleted) return { deleted: false, wasUnread: false };

	const wasUnread = deleted.read === 'false';
	broadcastSSE({
		type: 'notification_deleted',
		payload: { notificationId, wasUnread }
	});

	return { deleted: true, wasUnread };
}

export async function deleteAllNotifications(): Promise<{ deletedCount: number; deletedUnreadCount: number }> {
	const deleted = await db
		.delete(adminNotifications)
		.returning({ read: adminNotifications.read });

	const deletedCount = deleted.length;
	const deletedUnreadCount = deleted.filter((row) => row.read === 'false').length;

	broadcastSSE({
		type: 'notification_deleted_all',
		payload: { deletedCount, deletedUnreadCount }
	});

	return { deletedCount, deletedUnreadCount };
}

export async function getUnreadNotificationCount(): Promise<number> {
	const { count } = await import('drizzle-orm');
	const [result] = await db
		.select({ value: count() })
		.from(adminNotifications)
		.where(eq(adminNotifications.read, 'false'));
	return Number(result?.value ?? 0);
}

// ─── Flush on shutdown ─────────────────────────────────────────────────────

process.on('SIGTERM', () => {
	if (flushTimer) clearTimeout(flushTimer);
	flushBuffer().catch(() => process.exit(0));
});

process.on('SIGINT', () => {
	if (flushTimer) clearTimeout(flushTimer);
	flushBuffer().catch(() => process.exit(0));
});
