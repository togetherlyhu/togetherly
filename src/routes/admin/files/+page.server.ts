import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { files, couples, uploadSessions } from '$lib/server/db/schema';
import { eq, and, isNull, desc, ilike, or, sql, count } from 'drizzle-orm';
import type { Actions } from './$types';
import { fail } from '@sveltejs/kit';
import {
	cancelMultipartUpload,
	permanentDeleteFile,
	softDeleteFile
} from '$lib/server/services/upload';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'content.view');

	const statusFilter = url.searchParams.get('status');
	const mediaFilter = (url.searchParams.get('media') ?? '').trim().toLowerCase();
	const q = (url.searchParams.get('q') ?? url.searchParams.get('search') ?? url.searchParams.get('couple') ?? '').trim();
	const cursor = url.searchParams.get('cursor');
	const showTrashed = url.searchParams.get('trashed') === 'true';

	const conditions = [];

	if (statusFilter) {
		conditions.push(eq(files.uploadStatus, statusFilter as string));
	} else if (!showTrashed) {
		conditions.push(isNull(files.deletedAt));
	}

	if (mediaFilter === 'image') {
		conditions.push(sql`${files.mimeType} like 'image/%'`);
	} else if (mediaFilter === 'video') {
		conditions.push(sql`${files.mimeType} like 'video/%'`);
	} else if (mediaFilter === 'other') {
		conditions.push(sql`(${files.mimeType} not like 'image/%' and ${files.mimeType} not like 'video/%')`);
	}

	if (q) {
		const like = `%${q}%`;
		conditions.push(
			sql`(
				${files.originalName} ilike ${like}
				or ${files.id}::text ilike ${like}
				or ${files.coupleId}::text ilike ${like}
				or coalesce(${files.entityType}, '') ilike ${like}
				or coalesce(${files.mimeType}, '') ilike ${like}
				or exists (
					select 1 from "couples" c
					where c."id" = ${files.coupleId}
					and (coalesce(c."display_name", '') ilike ${like} or coalesce(c."name", '') ilike ${like})
				)
			)`
		);
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	const PAGE_SIZE = 50;

	const [totalResult] = await db.select({ value: count() }).from(files).where(whereClause);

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
	const [trashCountResult] = await db
		.select({ value: count() })
		.from(files)
		.where(sql`${files.deletedAt} IS NOT NULL`);

	const [processingStats] = await db
		.select({
			pending: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'pending' THEN 1 END)::int`,
			processing: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'processing' THEN 1 END)::int`,
			completed: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'completed' THEN 1 END)::int`,
			failed: sql<string>`COUNT(CASE WHEN ${files.processingStatus} = 'failed' THEN 1 END)::int`
		})
		.from(files)
		.where(and(isNull(files.deletedAt), eq(files.uploadStatus, 'completed')));

	return {
		files: fileRows,
		coupleMap,
		total,
		hasMore,
		nextCursor,
		filters: {
			status: statusFilter,
			media: ['image', 'video', 'other'].includes(mediaFilter) ? mediaFilter : '',
			q,
			trashed: showTrashed
		},
		storageStats: {
			totalUsed: Number(storageStats?.totalUsed ?? 0),
			totalFiles: total,
			activeFiles: Number(storageStats?.activeFiles ?? 0),
			trashedFiles: Number(storageStats?.trashedFiles ?? 0)
		},
		trashCount: Number(trashCountResult?.value ?? 0),
		processingStats: {
			pending: Number(processingStats?.pending ?? 0),
			processing: Number(processingStats?.processing ?? 0),
			completed: Number(processingStats?.completed ?? 0),
			failed: Number(processingStats?.failed ?? 0)
		}
	};
};

export const actions = {
	moveFailedUploadsToTrash: async ({ locals }) => {
		requirePermission(locals, 'content.moderate');
		const adminId = locals.participant?.id;
		if (!adminId) return fail(403, { error: 'Admin participant not found' });

		const failedFiles = await db
			.select({ id: files.id, coupleId: files.coupleId })
			.from(files)
			.where(and(eq(files.uploadStatus, 'failed'), isNull(files.deletedAt)));

		let moved = 0;
		let failed = 0;

		for (const file of failedFiles) {
			try {
				await softDeleteFile(file.coupleId, file.id, adminId);
				moved++;
			} catch (error) {
				failed++;
				logger.error({
					category: 'Storage',
					event: 'Failed to move failed upload to trash',
					userId: adminId,
					metadata: { fileId: file.id, adminId: locals.participant?.id },
					error
				});
			}
		}

		logger.audit({
			category: 'Storage',
			event: 'Admin moved failed uploads to trash',
			userId: adminId,
			metadata: { moved, failed }
		});

		return { success: true, bulkAction: 'failedUploadsToTrash', affected: moved, failed };
	},
	clearTrash: async ({ locals }) => {
		requirePermission(locals, 'content.moderate');
		const adminId = locals.participant?.id;
		if (!adminId) return fail(403, { error: 'Admin participant not found' });

		const trashedFiles = await db
			.select({ id: files.id, coupleId: files.coupleId })
			.from(files)
			.where(sql`${files.deletedAt} IS NOT NULL`);
		const activeUploads = await db
			.select({
				id: uploadSessions.id,
				fileId: uploadSessions.fileId,
				coupleId: uploadSessions.coupleId
			})
			.from(uploadSessions)
			.where(eq(uploadSessions.status, 'active'));
		const uploadsByFile = new Map<string, typeof activeUploads>();
		for (const upload of activeUploads) {
			const current = uploadsByFile.get(upload.fileId) ?? [];
			current.push(upload);
			uploadsByFile.set(upload.fileId, current);
		}

		let deleted = 0;
		let failed = 0;

		for (const file of trashedFiles) {
			try {
				for (const upload of uploadsByFile.get(file.id) ?? []) {
					await cancelMultipartUpload(upload.coupleId, upload.id);
				}
				await permanentDeleteFile(file.coupleId, file.id);
				deleted++;
			} catch (error) {
				failed++;
				logger.error({
					category: 'Storage',
					event: 'Failed to permanently delete trashed file',
					userId: adminId,
					metadata: { fileId: file.id, adminId },
					error
				});
			}
		}

		logger.audit({
			category: 'Storage',
			event: 'Admin cleared file trash',
			userId: adminId,
			metadata: { deleted, failed, adminId }
		});

		return { success: true, bulkAction: 'trashCleared', affected: deleted, failed };
	},
	deleteFile: async ({ request, locals }) => {
		requirePermission(locals, 'content.moderate');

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
					userId: locals.participant?.id,
					metadata: { fileId, coupleId, deletedBy: locals.participant?.id }
				});
			} else {
				await softDeleteFile(coupleId, fileId, locals.participant?.id ?? 'admin');
				logger.audit({
					category: 'Storage',
					event: 'File soft-deleted by admin',
					userId: locals.participant?.id,
					metadata: { fileId, coupleId, deletedBy: locals.participant?.id }
				});
			}
		} catch {
			return fail(500, { error: 'Failed to delete file' });
		}

		return { success: true };
	}
} satisfies Actions;
