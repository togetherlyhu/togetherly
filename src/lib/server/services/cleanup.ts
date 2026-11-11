import {
	AbortMultipartUploadCommand,
	DeleteObjectCommand,
	HeadObjectCommand,
	ListMultipartUploadsCommand
} from '@aws-sdk/client-s3';
import { r2, BUCKET } from './r2';
import { db } from '$lib/server/db';
import { files, photos, uploadSessions } from '$lib/server/db/schema';
import { eq, and, asc, gt, lt, sql, type SQL } from 'drizzle-orm';
import { logger } from './logging/logger';

// ─── Cleanup: Expired Upload Sessions ──────────────────────────────────────

export async function cleanupExpiredSessions(): Promise<number> {
	const now = new Date();

	const expiredSessions = await db
		.select({
			id: uploadSessions.id,
			fileId: uploadSessions.fileId,
			key: uploadSessions.key,
			r2UploadId: uploadSessions.r2UploadId
		})
		.from(uploadSessions)
		.where(and(eq(uploadSessions.status, 'active'), lt(uploadSessions.expiresAt, now)));

	if (expiredSessions.length === 0) return 0;

	let cleaned = 0;

	for (const session of expiredSessions) {
		try {
			const abortCommand = new AbortMultipartUploadCommand({
				Bucket: BUCKET,
				Key: session.key,
				UploadId: session.r2UploadId
			});
			await r2.send(abortCommand);
		} catch {
			// R2 may have already cleaned up
		}

		await db
			.update(uploadSessions)
			.set({ status: 'cancelled', updatedAt: now })
			.where(eq(uploadSessions.id, session.id));

		await db
			.update(files)
			.set({ uploadStatus: 'cancelled', updatedAt: now })
			.where(eq(files.id, session.fileId));

		cleaned++;
	}

	logger.info({
		category: 'Upload',
		event: 'Cleaned up expired upload sessions',
		metadata: { count: cleaned }
	});

	return cleaned;
}

// ─── Cleanup: Stuck R2 Multipart Uploads ────────────────────────────────────

export async function cleanupStuckR2MultipartUploads(): Promise<{
	aborted: number;
	failed: number;
	databaseErrors: number;
}> {
	const cutoff = new Date(Date.now() - 5 * 60 * 1000);
	let aborted = 0;
	let failed = 0;
	let databaseErrors = 0;
	let keyMarker: string | undefined;
	let uploadIdMarker: string | undefined;
	let isTruncated = true;

	while (isTruncated) {
		const result = await r2.send(
			new ListMultipartUploadsCommand({
				Bucket: BUCKET,
				Prefix: 'originals/',
				KeyMarker: keyMarker,
				UploadIdMarker: uploadIdMarker
			})
		);

		for (const upload of result.Uploads ?? []) {
			if (!upload.Key || !upload.UploadId || !upload.Initiated || upload.Initiated >= cutoff) {
				continue;
			}

			try {
				await r2.send(
					new AbortMultipartUploadCommand({
						Bucket: BUCKET,
						Key: upload.Key,
						UploadId: upload.UploadId
					})
				);
				aborted++;
			} catch (error) {
				failed++;
				logger.error({
					category: 'Upload',
					event: 'Failed to abort stuck R2 multipart upload',
					metadata: { key: upload.Key, uploadId: upload.UploadId },
					error
				});
				continue;
			}

			try {
				const sessions = await db
					.select({ id: uploadSessions.id, fileId: uploadSessions.fileId })
					.from(uploadSessions)
					.where(
						and(eq(uploadSessions.r2UploadId, upload.UploadId), eq(uploadSessions.status, 'active'))
					);

				await db.transaction(async (tx) => {
					for (const session of sessions) {
						const now = new Date();
						await tx
							.update(uploadSessions)
							.set({ status: 'cancelled', updatedAt: now })
							.where(eq(uploadSessions.id, session.id));
						await tx
							.update(files)
							.set({ uploadStatus: 'cancelled', updatedAt: now })
							.where(eq(files.id, session.fileId));
					}
				});
			} catch (error) {
				databaseErrors++;
				logger.error({
					category: 'Upload',
					event: 'Failed to reconcile aborted R2 multipart upload',
					metadata: { key: upload.Key, uploadId: upload.UploadId },
					error
				});
			}
		}

		isTruncated = result.IsTruncated ?? false;
		keyMarker = result.NextKeyMarker;
		uploadIdMarker = result.NextUploadIdMarker;
		if (isTruncated && !keyMarker) {
			throw new Error('R2 multipart upload listing is truncated without a continuation key');
		}
	}

	logger.info({
		category: 'Upload',
		event: 'Cleaned up stuck R2 multipart uploads',
		metadata: { aborted, failed, databaseErrors, cutoff }
	});

	return { aborted, failed, databaseErrors };
}

// ─── Reconcile Completed Database Files With R2 ────────────────────────────

function isMissingR2Object(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false;
	const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
	return (
		candidate.$metadata?.httpStatusCode === 404 ||
		candidate.name === 'NotFound' ||
		candidate.name === 'NoSuchKey'
	);
}

export async function syncCompletedFilesWithR2(): Promise<{
	checked: number;
	removedFiles: number;
	removedPhotos: number;
	failedChecks: number;
}> {
	let checked = 0;
	let removedFiles = 0;
	let removedPhotos = 0;
	let failedChecks = 0;
	let cursor: string | null = null;
	let hasMore = true;

	while (hasMore) {
		const conditions: SQL | undefined = cursor
			? and(eq(files.uploadStatus, 'completed'), gt(files.id, cursor))
			: eq(files.uploadStatus, 'completed');
		const batch = await db
			.select({ id: files.id, storedKey: files.storedKey })
			.from(files)
			.where(conditions)
			.orderBy(asc(files.id))
			.limit(200);

		if (batch.length === 0) break;
		cursor = batch[batch.length - 1].id;
		hasMore = batch.length === 200;

		for (let index = 0; index < batch.length; index += 10) {
			const checks = await Promise.all(
				batch.slice(index, index + 10).map(async (file) => {
					try {
						await r2.send(new HeadObjectCommand({ Bucket: BUCKET, Key: file.storedKey }));
						return { file, exists: true as const };
					} catch (error) {
						if (isMissingR2Object(error)) return { file, exists: false as const };
						return { file, error };
					}
				})
			);

			for (const result of checks) {
				checked++;
				if ('error' in result) {
					failedChecks++;
					logger.error({
						category: 'Storage',
						event: 'Failed to check R2 object during file sync',
						metadata: { fileId: result.file.id, key: result.file.storedKey },
						error: result.error
					});
					continue;
				}
				if (result.exists) continue;

				try {
					const deleted = await db.transaction(async (tx) => {
						const [current] = await tx
							.select({ id: files.id })
							.from(files)
							.where(
								and(
									eq(files.id, result.file.id),
									eq(files.storedKey, result.file.storedKey),
									eq(files.uploadStatus, 'completed')
								)
							)
							.for('update')
							.limit(1);
						if (!current) return null;

						const deletedPhotoRows = await tx
							.delete(photos)
							.where(eq(photos.fileId, current.id))
							.returning({ id: photos.id });
						await tx.delete(files).where(eq(files.id, current.id));
						return deletedPhotoRows.length;
					});

					if (deleted !== null) {
						removedFiles++;
						removedPhotos += deleted;
					}
				} catch (error) {
					failedChecks++;
					logger.error({
						category: 'Storage',
						event: 'Failed to remove database file missing from R2',
						metadata: { fileId: result.file.id, key: result.file.storedKey },
						error
					});
				}
			}
		}
	}

	logger.info({
		category: 'Storage',
		event: 'Synchronized completed database files with R2',
		metadata: { checked, removedFiles, removedPhotos, failedChecks }
	});

	return { checked, removedFiles, removedPhotos, failedChecks };
}

// ─── Cleanup: Expired Trash ────────────────────────────────────────────────

export async function cleanupExpiredTrash(): Promise<number> {
	const now = new Date();

	const expiredFiles = await db
		.select({
			id: files.id,
			storedKey: files.storedKey,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(sql`${files.deletedAt} IS NOT NULL`, lt(files.trashExpiresAt, now)));

	if (expiredFiles.length === 0) return 0;

	let cleaned = 0;

	for (const file of expiredFiles) {
		const keysToDelete: string[] = [file.storedKey];

		if (file.processedKeys) {
			const processedKeys = file.processedKeys as Record<string, string>;
			for (const key of Object.values(processedKeys)) {
				if (typeof key === 'string') keysToDelete.push(key);
			}
		}

		await Promise.all(
			keysToDelete.map((key) =>
				r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key })).catch(() => {})
			)
		);

		await db.delete(files).where(eq(files.id, file.id));
		cleaned++;
	}

	logger.info({
		category: 'Upload',
		event: 'Cleaned up expired trash',
		metadata: { count: cleaned }
	});

	return cleaned;
}

// ─── Cleanup: Stale Processing ─────────────────────────────────────────────

export async function cleanupStaleProcessing(): Promise<number> {
	const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

	const staleFiles = await db
		.select({
			id: files.id
		})
		.from(files)
		.where(and(eq(files.processingStatus, 'pending'), lt(files.createdAt, oneHourAgo)));

	if (staleFiles.length === 0) return 0;

	let cleaned = 0;

	for (const file of staleFiles) {
		await db
			.update(files)
			.set({
				processingStatus: 'failed',
				processingError: 'Processing timed out',
				updatedAt: new Date()
			})
			.where(eq(files.id, file.id));
		cleaned++;
	}

	logger.info({
		category: 'Processing',
		event: 'Cleaned up stale processing jobs',
		metadata: { count: cleaned }
	});

	return cleaned;
}

// ─── Run All Cleanup Jobs ──────────────────────────────────────────────────

export async function runCleanupJobs(): Promise<{
	expiredSessions: number;
	expiredTrash: number;
	staleProcessing: number;
}> {
	const [expiredSessions, expiredTrash, staleProcessing] = await Promise.all([
		cleanupExpiredSessions().catch((err) => {
			logger.error({
				category: 'Upload',
				event: 'Failed to clean expired sessions',
				error: err
			});
			return 0;
		}),
		cleanupExpiredTrash().catch((err) => {
			logger.error({
				category: 'Upload',
				event: 'Failed to clean expired trash',
				error: err
			});
			return 0;
		}),
		cleanupStaleProcessing().catch((err) => {
			logger.error({
				category: 'Processing',
				event: 'Failed to clean stale processing',
				error: err
			});
			return 0;
		})
	]);

	return { expiredSessions, expiredTrash, staleProcessing };
}

// ─── Scheduler ─────────────────────────────────────────────────────────────

let cleanupInterval: ReturnType<typeof setInterval> | null = null;

export function startCleanupScheduler(intervalMs: number = 60 * 60 * 1000): void {
	if (cleanupInterval) return;

	// Run once on start (delayed 30s to let server boot)
	setTimeout(() => {
		runCleanupJobs().catch(() => {});
	}, 30_000);

	cleanupInterval = setInterval(() => {
		runCleanupJobs().catch(() => {});
	}, intervalMs);

	logger.info({
		category: 'System',
		event: 'Cleanup scheduler started',
		metadata: { intervalMs }
	});
}

export function stopCleanupScheduler(): void {
	if (cleanupInterval) {
		clearInterval(cleanupInterval);
		cleanupInterval = null;
	}
}
