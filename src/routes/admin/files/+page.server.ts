import type { PageServerLoad } from './$types';
import { requireAdmin } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { files, couples, participants } from '$lib/server/db/schema';
import { eq, and, isNull, desc, ilike, sql, count } from 'drizzle-orm';
import type { Actions } from './$types';
import { fail } from '@sveltejs/kit';
import { permanentDeleteFile } from '$lib/server/services/upload';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals, url }) => {
	requireAdmin(locals.isAdmin);

	const statusFilter = url.searchParams.get('status');
	const coupleFilter = url.searchParams.get('coupleId');
	const search = url.searchParams.get('search');
	const cursor = url.searchParams.get('cursor');
	const showTrashed = url.searchParams.get('trashed') === 'true';

	const conditions = [];

	if (statusFilter) {
		conditions.push(eq(files.uploadStatus, statusFilter as string));
	} else if (!showTrashed) {
		conditions.push(isNull(files.deletedAt));
	}

	if (coupleFilter) {
		conditions.push(eq(files.coupleId, coupleFilter));
	}

	if (search) {
		conditions.push(ilike(files.originalName, `%${search}%`));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const PAGE_SIZE = 50;

	const [totalResult] = await db
		.select({ value: count() })
		.from(files)
		.where(whereClause);

	const total = Number(totalResult?.value ?? 0);

	let query = db
		.select({
			id: files.id,
			coupleId: files.coupleId,
			originalName: files.originalName,
			mimeType: files.mimeType,
			fileSize: files.fileSize,
			entityType: files.entityType,
			uploadStatus: files.uploadStatus,
			processingStatus: files.processingStatus,
			createdAt: files.createdAt,
			deletedAt: files.deletedAt,
			checksum: files.checksum,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(whereClause)
		.orderBy(desc(files.createdAt))
		.limit(PAGE_SIZE + 1);

	if (cursor) {
		const [cursorRow] = await db
			.select({ createdAt: files.createdAt })
			.from(files)
			.where(eq(files.id, cursor))
			.limit(1);

		if (cursorRow) {
			query = db
				.select({
					id: files.id,
					coupleId: files.coupleId,
					originalName: files.originalName,
					mimeType: files.mimeType,
					fileSize: files.fileSize,
					entityType: files.entityType,
					uploadStatus: files.uploadStatus,
					processingStatus: files.processingStatus,
					createdAt: files.createdAt,
					deletedAt: files.deletedAt,
					checksum: files.checksum,
					processedKeys: files.processedKeys
				})
				.from(files)
				.where(
					whereClause
						? and(whereClause, sql`${files.createdAt} < ${cursorRow.createdAt}`)
						: sql`${files.createdAt} < ${cursorRow.createdAt}`
				)
				.orderBy(desc(files.createdAt))
				.limit(PAGE_SIZE + 1);
		}
	}

	const rows = await query;
	const hasMore = rows.length > PAGE_SIZE;
	const fileRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
	const nextCursor = hasMore && fileRows.length > 0 ? fileRows[fileRows.length - 1].id : null;

	const coupleIds = [...new Set(fileRows.map((f) => f.coupleId))];
	let coupleMap: Record<string, string> = {};

	if (coupleIds.length > 0) {
		const coupleRows = await db
			.select({ id: couples.id, name: couples.name })
			.from(couples)
			.where(sql`${couples.id} IN ${coupleIds}`);
		coupleMap = Object.fromEntries(coupleRows.map((c) => [c.id, c.name ?? 'Ismeretlen']));
	}

	const [storageStats] = await db
		.select({
			totalUsed: sql<string>`COALESCE(SUM(CASE WHEN ${files.deletedAt} IS NULL THEN ${files.fileSize} ELSE 0 END), 0)::bigint`,
			totalFiles: count(),
			activeFiles: sql<string>`COUNT(CASE WHEN ${files.deletedAt} IS NULL THEN 1 END)::int`,
			trashedFiles: sql<string>`COUNT(CASE WHEN ${files.deletedAt} IS NOT NULL THEN 1 END)::int`
		})
		.from(files)
		.where(eq(files.uploadStatus, 'completed'));

	const [processingStats] = await db
		.select({
			pending: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'pending' THEN 1 END)::int`,
			processing: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'processing' THEN 1 END)::int`,
			completed: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'completed' THEN 1 END)::int`,
			failed: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'failed' THEN 1 END)::int`
		})
		.from(files)
		.where(and(isNull(files.deletedAt), eq(files.uploadStatus, 'completed')));

	const allCouples = await db
		.select({ id: couples.id, name: couples.name })
		.from(couples);

	return {
		files: fileRows,
		coupleMap,
		allCouples,
		total,
		hasMore,
		nextCursor,
		filters: {
			status: statusFilter,
			coupleId: coupleFilter,
			search,
			trashed: showTrashed
		},
		storageStats: {
			totalUsed: Number(storageStats?.totalUsed ?? 0),
			totalFiles: total,
			activeFiles: Number(storageStats?.activeFiles ?? 0),
			trashedFiles: Number(storageStats?.trashedFiles ?? 0)
		},
		processingStats: {
			pending: Number(processingStats?.pending ?? 0),
			processing: Number(processingStats?.processing ?? 0),
			completed: Number(processingStats?.completed ?? 0),
			failed: Number(processingStats?.failed ?? 0)
		}
	};
};

export const actions = {
	deleteFile: async ({ request, locals }) => {
		requireAdmin(locals.isAdmin);

		const formData = await request.formData();
		const fileId = formData.get('fileId') as string;
		const permanent = formData.get('permanent') === 'true';

		if (!fileId) return fail(400, { error: 'Missing fileId' });

		const [fileRow] = await db
			.select({ coupleId: files.coupleId })
			.from(files)
			.where(eq(files.id, fileId))
			.limit(1);

		if (!fileRow) return fail(404, { error: 'File not found' });

		const coupleId = fileRow.coupleId;

		try {
			if (permanent) {
				await permanentDeleteFile(coupleId, fileId);
				logger.audit({
					category: 'Storage',
					event: 'File permanently deleted by admin',
					metadata: { fileId, coupleId, deletedBy: locals.participant?.id }
				});
			} else {
				const { softDeleteFile } = await import('$lib/server/services/upload');
				await softDeleteFile(coupleId, fileId, locals.participant?.id ?? 'admin');
				logger.audit({
					category: 'Storage',
					event: 'File soft-deleted by admin',
					metadata: { fileId, coupleId, deletedBy: locals.participant?.id }
				});
			}
		} catch (err) {
			return fail(500, { error: 'Failed to delete file' });
		}

		return { success: true };
	}
} satisfies Actions;
