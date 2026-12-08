import {
	CreateMultipartUploadCommand,
	CompleteMultipartUploadCommand,
	AbortMultipartUploadCommand,
	HeadObjectCommand,
	DeleteObjectCommand,
	ListPartsCommand,
	UploadPartCommand,
	type CompletedPart
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { r2, BUCKET } from './r2';
import { config } from '$lib/server/config/env';
import { db } from '$lib/server/db';
import { files, uploadSessions } from '$lib/server/db/schema';
import { eq, and, isNull, sum, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { logger } from './logging/logger';
import { hasPlusAccess } from './entitlements';
import { enqueueProcessing } from './processingQueue';
import { validateMimeMagicBytes, computeFileChecksum } from './fileValidation';

// ─── Constants ─────────────────────────────────────────────────────────────

const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'heic', 'heif'];
const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'mov'];
const ALL_ALLOWED_EXTENSIONS = [...ALLOWED_IMAGE_EXTENSIONS, ...ALLOWED_VIDEO_EXTENSIONS];

const IMAGE_MIME_PREFIXES = ['image/jpeg', 'image/png', 'image/gif', 'image/heic', 'image/heif'];
const VIDEO_MIME_PREFIXES = ['video/mp4', 'video/quicktime'];

// ─── Helpers ───────────────────────────────────────────────────────────────

function getExtension(fileName: string): string {
	const parts = fileName.split('.');
	return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

function getMaxFileSize(mimeType: string): number {
	if (IMAGE_MIME_PREFIXES.some((p) => mimeType.startsWith(p))) {
		return config.upload.maxImageSizeMb * 1024 * 1024;
	}
	if (VIDEO_MIME_PREFIXES.some((p) => mimeType.startsWith(p))) {
		return config.upload.maxVideoSizeMb * 1024 * 1024;
	}
	return config.upload.maxImageSizeMb * 1024 * 1024;
}

export function getStorageKey(coupleId: string, ext: string): string {
	return `originals/${coupleId}/${randomUUID()}.${ext}`;
}

function calculatePartSize(totalBytes: number): number {
	const defaultPartSize = config.upload.multipartPartSizeMb * 1024 * 1024;
	const maxParts = 10000;
	const minPartSize = 5 * 1024 * 1024; // R2 minimum (5 MB part minimum)

	if (totalBytes <= defaultPartSize) {
		return Math.max(minPartSize, totalBytes);
	}

	let partSize = defaultPartSize;
	while (Math.ceil(totalBytes / partSize) > maxParts) {
		partSize *= 2;
	}

	return Math.max(minPartSize, partSize);
}

// ─── Validation ────────────────────────────────────────────────────────────

export interface InitUploadInput {
	fileName: string;
	fileSize: number;
	mimeType: string;
	entityType: string;
	entityId?: string;
}

export interface InitUploadResult {
	fileId: string;
	uploadSessionId: string;
	r2UploadId: string;
	key: string;
	partSize: number;
	totalParts: number;
	presignedUrls: { partNumber: number; url: string; expiresAt: Date }[];
}

export async function initMultipartUpload(
	coupleId: string,
	uploaderId: string,
	input: InitUploadInput
): Promise<InitUploadResult> {
	const ext = getExtension(input.fileName);
	if (!ext || !ALL_ALLOWED_EXTENSIONS.includes(ext)) {
		throw new UploadError('INVALID_EXTENSION', `Extension .${ext} is not allowed`);
	}

	if (input.fileSize <= 0) {
		throw new UploadError('INVALID_SIZE', 'File size must be greater than 0');
	}

	const maxSize = getMaxFileSize(input.mimeType);
	if (input.fileSize > maxSize) {
		throw new UploadError(
			'FILE_TOO_LARGE',
			`File size ${Math.round(input.fileSize / 1024 / 1024)}MB exceeds limit of ${Math.round(maxSize / 1024 / 1024)}MB`
		);
	}

	const plus = await hasPlusAccess(coupleId);
	const maxStorageGb = plus ? 5 : config.upload.maxCoupleStorageGb;
	const maxStorageBytes = maxStorageGb * 1024 * 1024 * 1024;
	const [storageResult] = await db
		.select({ total: sum(files.fileSize) })
		.from(files)
		.where(
			and(
				eq(files.coupleId, coupleId),
				eq(files.uploadStatus, 'completed'),
				isNull(files.deletedAt)
			)
		);

	const currentStorage = Number(storageResult?.total ?? 0);
	if (currentStorage + input.fileSize > maxStorageBytes) {
		throw new UploadError(
			'STORAGE_QUOTA_EXCEEDED',
			`Storage quota exceeded. Used ${Math.round((currentStorage / 1024 / 1024 / 1024) * 100) / 100}GB of ${maxStorageGb}GB`
		);
	}

	const key = getStorageKey(coupleId, ext);
	const partSize = calculatePartSize(input.fileSize);
	const totalParts = Math.ceil(input.fileSize / partSize);

	const createCommand = new CreateMultipartUploadCommand({
		Bucket: BUCKET,
		Key: key,
		ContentType: input.mimeType,
		Metadata: {
			coupleId,
			uploaderId,
			entityType: input.entityType
		}
	});

	const createResponse = await r2.send(createCommand);
	const r2UploadId = createResponse.UploadId!;

	const [fileRecord] = await db
		.insert(files)
		.values({
			coupleId,
			uploaderId,
			entityType: input.entityType,
			originalName: input.fileName,
			storedKey: key,
			bucket: BUCKET,
			extension: ext,
			mimeType: input.mimeType,
			fileSize: input.fileSize,
			uploadStatus: 'pending',
			checksum: ''
		})
		.returning();

	const expiresAt = new Date(Date.now() + config.upload.sessionExpiryHours * 60 * 60 * 1000);

	const [session] = await db
		.insert(uploadSessions)
		.values({
			fileId: fileRecord.id,
			coupleId,
			r2UploadId,
			bucket: BUCKET,
			key,
			totalBytes: input.fileSize,
			expiresAt
		})
		.returning();

	const presignedUrls = await Promise.all(
		Array.from({ length: totalParts }, async (_, i) => {
			const partNumber = i + 1;
			const command = new UploadPartCommand({
				Bucket: BUCKET,
				Key: key,
				PartNumber: partNumber,
				UploadId: r2UploadId
			});
			const url = await getSignedUrl(r2, command, {
				expiresIn: config.upload.presignedUploadUrlExpiry
			});
			return {
				partNumber,
				url,
				expiresAt: new Date(Date.now() + config.upload.presignedUploadUrlExpiry * 1000)
			};
		})
	);

	logger.info({
		category: 'Upload',
		event: 'Multipart upload initialized',
		metadata: {
			fileId: fileRecord.id,
			uploadSessionId: session.id,
			coupleId,
			fileSize: input.fileSize,
			totalParts,
			entityType: input.entityType
		}
	});

	return {
		fileId: fileRecord.id,
		uploadSessionId: session.id,
		r2UploadId,
		key,
		partSize,
		totalParts,
		presignedUrls
	};
}

// ─── Complete Upload ───────────────────────────────────────────────────────

export interface CompleteUploadInput {
	uploadSessionId: string;
	parts: { partNumber: number; etag: string }[];
}

export async function completeMultipartUpload(
	coupleId: string,
	input: CompleteUploadInput
): Promise<{ fileId: string; status: string }> {
	const [session] = await db
		.select()
		.from(uploadSessions)
		.where(
			and(
				eq(uploadSessions.id, input.uploadSessionId),
				eq(uploadSessions.coupleId, coupleId),
				eq(uploadSessions.status, 'active')
			)
		)
		.limit(1);

	if (!session) {
		throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found or not active');
	}

	if (new Date() > session.expiresAt) {
		throw new UploadError('SESSION_EXPIRED', 'Upload session has expired');
	}

	const completedParts: CompletedPart[] = input.parts
		.sort((a, b) => a.partNumber - b.partNumber)
		.map((p) => ({
			PartNumber: p.partNumber,
			ETag: p.etag
		}));

	const completeCommand = new CompleteMultipartUploadCommand({
		Bucket: BUCKET,
		Key: session.key,
		UploadId: session.r2UploadId,
		MultipartUpload: { Parts: completedParts }
	});

	await r2.send(completeCommand);

	const headCommand = new HeadObjectCommand({
		Bucket: BUCKET,
		Key: session.key
	});
	const headResponse = await r2.send(headCommand);

	const [fileRecord] = await db.select().from(files).where(eq(files.id, session.fileId)).limit(1);

	if (!fileRecord) {
		throw new UploadError('FILE_NOT_FOUND', 'File record not found');
	}

	if (headResponse.ContentLength !== fileRecord.fileSize) {
		await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: session.key }));
		throw new UploadError(
			'SIZE_MISMATCH',
			`Expected ${fileRecord.fileSize} bytes, got ${headResponse.ContentLength}`
		);
	}

	const [mimeResult, checksum] = await Promise.all([
		validateMimeMagicBytes(session.key, fileRecord.mimeType),
		computeFileChecksum(session.key)
	]);

	if (!mimeResult.valid) {
		await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: session.key }));
		throw new UploadError(
			'MIME_MISMATCH',
			mimeResult.message ?? 'File content does not match declared MIME type'
		);
	}

	await db
		.update(files)
		.set({
			uploadStatus: 'completed',
			uploadCompletedAt: new Date(),
			etag: headResponse.ETag ?? null,
			checksum,
			updatedAt: new Date()
		})
		.where(eq(files.id, fileRecord.id));

	await db
		.update(uploadSessions)
		.set({ status: 'completed', updatedAt: new Date() })
		.where(eq(uploadSessions.id, session.id));

	logger.info({
		category: 'Upload',
		event: 'Multipart upload completed',
		metadata: {
			fileId: fileRecord.id,
			uploadSessionId: session.id,
			coupleId,
			fileSize: fileRecord.fileSize,
			etag: headResponse.ETag
		}
	});

	enqueueProcessing(fileRecord.id);

	return { fileId: fileRecord.id, status: 'completed' };
}

// ─── Cancel Upload ─────────────────────────────────────────────────────────

export async function cancelMultipartUpload(
	coupleId: string,
	uploadSessionId: string
): Promise<void> {
	const [session] = await db
		.select()
		.from(uploadSessions)
		.where(and(eq(uploadSessions.id, uploadSessionId), eq(uploadSessions.coupleId, coupleId)))
		.limit(1);

	if (!session) {
		throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found');
	}

	if (session.status === 'active') {
		try {
			const abortCommand = new AbortMultipartUploadCommand({
				Bucket: BUCKET,
				Key: session.key,
				UploadId: session.r2UploadId
			});
			await r2.send(abortCommand);
		} catch (err) {
			logger.warn({
				category: 'Upload',
				event: 'Failed to abort R2 multipart upload (may already be cleaned up)',
				metadata: { uploadSessionId, error: String(err) }
			});
		}
	}

	await db
		.update(uploadSessions)
		.set({ status: 'cancelled', updatedAt: new Date() })
		.where(eq(uploadSessions.id, session.id));

	await db
		.update(files)
		.set({ uploadStatus: 'cancelled', updatedAt: new Date() })
		.where(eq(files.id, session.fileId));

	logger.info({
		category: 'Upload',
		event: 'Multipart upload cancelled',
		metadata: { fileId: session.fileId, uploadSessionId, coupleId }
	});
}

// ─── Sign Part ─────────────────────────────────────────────────────────────

export async function signPart(
	coupleId: string,
	uploadSessionId: string,
	partNumber: number
): Promise<{ partNumber: number; url: string; expiresAt: Date }> {
	const [session] = await db
		.select()
		.from(uploadSessions)
		.where(
			and(
				eq(uploadSessions.id, uploadSessionId),
				eq(uploadSessions.coupleId, coupleId),
				eq(uploadSessions.status, 'active')
			)
		)
		.limit(1);

	if (!session) {
		throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found or not active');
	}

	if (new Date() > session.expiresAt) {
		throw new UploadError('SESSION_EXPIRED', 'Upload session has expired');
	}

	const command = new UploadPartCommand({
		Bucket: BUCKET,
		Key: session.key,
		PartNumber: partNumber,
		UploadId: session.r2UploadId
	});

	const url = await getSignedUrl(r2, command, {
		expiresIn: config.upload.presignedUploadUrlExpiry
	});

	return {
		partNumber,
		url,
		expiresAt: new Date(Date.now() + config.upload.presignedUploadUrlExpiry * 1000)
	};
}

// ─── Resume Upload ─────────────────────────────────────────────────────────

export async function resumeUpload(
	coupleId: string,
	uploadSessionId: string
): Promise<{
	completedParts: { partNumber: number; etag: string; size: number }[];
	presignedUrls: { partNumber: number; url: string; expiresAt: Date }[];
}> {
	const [session] = await db
		.select()
		.from(uploadSessions)
		.where(
			and(
				eq(uploadSessions.id, uploadSessionId),
				eq(uploadSessions.coupleId, coupleId),
				eq(uploadSessions.status, 'active')
			)
		)
		.limit(1);

	if (!session) {
		throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found or not active');
	}

	if (new Date() > session.expiresAt) {
		throw new UploadError('SESSION_EXPIRED', 'Upload session has expired');
	}

	const [fileRecord] = await db.select().from(files).where(eq(files.id, session.fileId)).limit(1);

	if (!fileRecord) {
		throw new UploadError('FILE_NOT_FOUND', 'File record not found');
	}

	let r2Parts: { PartNumber: number; ETag: string; Size: number }[] = [];
	try {
		const listCommand = new ListPartsCommand({
			Bucket: BUCKET,
			Key: session.key,
			UploadId: session.r2UploadId
		});
		const listResponse = await r2.send(listCommand);
		r2Parts = (listResponse.Parts ?? []).map((p) => ({
			PartNumber: p.PartNumber!,
			ETag: p.ETag!,
			Size: p.Size!
		}));
	} catch {
		// R2 may have already cleaned up the upload
	}

	const completedParts = r2Parts.map((p) => ({
		partNumber: p.PartNumber,
		etag: p.ETag,
		size: p.Size
	}));

	const completedPartNumbers = new Set(completedParts.map((p) => p.partNumber));
	const partSize = calculatePartSize(fileRecord.fileSize);
	const totalParts = Math.ceil(fileRecord.fileSize / partSize);

	const remainingPartNumbers = Array.from({ length: totalParts }, (_, i) => i + 1).filter(
		(n) => !completedPartNumbers.has(n)
	);

	const presignedUrls = await Promise.all(
		remainingPartNumbers.map(async (partNumber) => {
			const command = new UploadPartCommand({
				Bucket: BUCKET,
				Key: session.key,
				PartNumber: partNumber,
				UploadId: session.r2UploadId
			});
			const url = await getSignedUrl(r2, command, {
				expiresIn: config.upload.presignedUploadUrlExpiry
			});
			return {
				partNumber,
				url,
				expiresAt: new Date(Date.now() + config.upload.presignedUploadUrlExpiry * 1000)
			};
		})
	);

	return { completedParts, presignedUrls };
}

// ─── Download URL ──────────────────────────────────────────────────────────

export async function getDownloadUrl(
	coupleId: string,
	fileId: string,
	variant?: string,
	download?: boolean,
	trackDownload = true
): Promise<{ url: string; expiresAt: Date; contentType: string; cacheControl: string }> {
	const [fileRecord] = await db
		.select()
		.from(files)
		.where(and(eq(files.id, fileId), eq(files.coupleId, coupleId), isNull(files.deletedAt)))
		.limit(1);

	if (!fileRecord) {
		throw new UploadError('FILE_NOT_FOUND', 'File not found');
	}

	if (fileRecord.uploadStatus !== 'completed') {
		throw new UploadError('FILE_NOT_READY', 'File upload is not complete');
	}

	let key = fileRecord.storedKey;
	let contentType = fileRecord.mimeType;

	if (variant && variant !== 'original' && fileRecord.processedKeys) {
		const processedKeys = fileRecord.processedKeys as Record<string, string>;
		const variantKey = processedKeys[variant];
		if (variantKey) {
			key = variantKey;
			if (variantKey.endsWith('.webp')) contentType = 'image/webp';
			else if (variantKey.endsWith('.jpg') || variantKey.endsWith('.jpeg')) contentType = 'image/jpeg';
			else if (variantKey.endsWith('.png')) contentType = 'image/png';
			else if (variantKey.endsWith('.mp4')) contentType = 'video/mp4';
			else if (variantKey.endsWith('.webm')) contentType = 'video/webm';
			else contentType = fileRecord.mimeType;
		}
	}

	const command = new HeadObjectCommand({ Bucket: BUCKET, Key: key });
	const headResponse = await r2.send(command);

	const usesCdn = !!config.upload.cdnBaseUrl && !download;

	let url: string;
	if (usesCdn) {
		url = `${config.upload.cdnBaseUrl!.replace(/\/+$/, '')}/${key}`;
	} else {
		const { GetObjectCommand } = await import('@aws-sdk/client-s3');
		const getCommand = new GetObjectCommand({
			Bucket: BUCKET,
			Key: key,
			ResponseContentType: headResponse.ContentType ?? contentType,
			ResponseCacheControl:
				variant && variant !== 'original'
					? 'public, max-age=31536000, immutable'
					: 'private, max-age=300',
			...(download
				? { ResponseContentDisposition: `attachment; filename="${fileRecord.originalName}"` }
				: {})
		});

		url = await getSignedUrl(r2, getCommand, {
			expiresIn: config.upload.presignedDownloadUrlExpiry
		});
	}

	if (trackDownload) {
		await db
			.update(files)
			.set({
				downloadCount: sql`${files.downloadCount} + 1`,
				lastAccessedAt: new Date(),
				updatedAt: new Date()
			})
			.where(eq(files.id, fileId));
	}

	if (trackDownload) {
		logger.info({
			category: 'Storage',
			event: 'File download URL generated',
			message: `${fileRecord.originalName} (${fileId}) [${variant ?? 'original'}] -> ${url}`,
			metadata: {
				fileId,
				fileName: fileRecord.originalName,
				coupleId,
				variant: variant ?? 'original',
				fileSize: fileRecord.fileSize,
				mimeType: fileRecord.mimeType,
				url,
				downloadCount: Number(fileRecord.downloadCount) + 1
			}
		});
	}

	return {
		url,
		expiresAt: usesCdn
			? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
			: new Date(Date.now() + config.upload.presignedDownloadUrlExpiry * 1000),
		contentType: headResponse.ContentType ?? contentType,
		cacheControl:
			variant && variant !== 'original'
				? 'public, max-age=31536000, immutable'
				: 'private, max-age=300'
	};
}

// ─── Soft Delete ───────────────────────────────────────────────────────────

export async function softDeleteFile(
	coupleId: string,
	fileId: string,
	deletedBy: string
): Promise<void> {
	const [fileRecord] = await db
		.select()
		.from(files)
		.where(and(eq(files.id, fileId), eq(files.coupleId, coupleId), isNull(files.deletedAt)))
		.limit(1);

	if (!fileRecord) {
		throw new UploadError('FILE_NOT_FOUND', 'File not found');
	}

	const trashExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

	await db
		.update(files)
		.set({
			deletedAt: new Date(),
			deletedBy,
			trashExpiresAt,
			updatedAt: new Date()
		})
		.where(eq(files.id, fileId));

	logger.info({
		category: 'Upload',
		event: 'File soft-deleted',
		metadata: { fileId, coupleId, deletedBy }
	});
}

export async function restoreFile(coupleId: string, fileId: string): Promise<void> {
	const [fileRecord] = await db
		.select()
		.from(files)
		.where(and(eq(files.id, fileId), eq(files.coupleId, coupleId)))
		.limit(1);

	if (!fileRecord || !fileRecord.deletedAt) {
		throw new UploadError('FILE_NOT_FOUND', 'File not found in trash');
	}

	await db
		.update(files)
		.set({
			deletedAt: null,
			deletedBy: null,
			trashExpiresAt: null,
			updatedAt: new Date()
		})
		.where(eq(files.id, fileId));

	logger.info({
		category: 'Upload',
		event: 'File restored from trash',
		metadata: { fileId, coupleId }
	});
}

// ─── List Files ────────────────────────────────────────────────────────────

export async function listCoupleFiles(
	coupleId: string,
	options: {
		entityType?: string;
		mimeType?: string;
		page?: number;
		limit?: number;
	} = {}
) {
	const page = options.page ?? 1;
	const limit = Math.min(options.limit ?? 20, 100);
	const offset = (page - 1) * limit;

	const conditions = [
		eq(files.coupleId, coupleId),
		eq(files.uploadStatus, 'completed'),
		isNull(files.deletedAt)
	];

	if (options.entityType) {
		conditions.push(eq(files.entityType, options.entityType));
	}
	if (options.mimeType) {
		conditions.push(sql`${files.mimeType} LIKE ${options.mimeType + '%'}`);
	}

	const [countResult] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(files)
		.where(and(...conditions));

	const fileList = await db
		.select()
		.from(files)
		.where(and(...conditions))
		.orderBy(files.createdAt)
		.limit(limit)
		.offset(offset);

	return {
		files: fileList,
		total: countResult?.count ?? 0,
		page,
		limit
	};
}

export async function listTrashedFiles(coupleId: string) {
	return db
		.select()
		.from(files)
		.where(and(eq(files.coupleId, coupleId), sql`${files.deletedAt} IS NOT NULL`))
		.orderBy(files.deletedAt);
}

// ─── Permanent Delete ──────────────────────────────────────────────────────

export async function permanentDeleteFile(coupleId: string, fileId: string): Promise<void> {
	const [fileRecord] = await db
		.select()
		.from(files)
		.where(and(eq(files.id, fileId), eq(files.coupleId, coupleId)))
		.limit(1);

	if (!fileRecord) {
		throw new UploadError('FILE_NOT_FOUND', 'File not found');
	}

	const keysToDelete: string[] = [fileRecord.storedKey];

	if (fileRecord.processedKeys) {
		const processedKeys = fileRecord.processedKeys as Record<string, string>;
		for (const key of Object.values(processedKeys)) {
			if (typeof key === 'string') keysToDelete.push(key);
		}
	}

	await Promise.all(
		keysToDelete.map((key) =>
			r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key })).catch((error) => {
				logger.error({
					category: 'Upload',
					event: 'Failed to delete R2 object during permanent delete',
					metadata: { key, error: String(error) },
					error
				});
				throw error;
			})
		)
	);

	await db.delete(files).where(eq(files.id, fileId));

	logger.info({
		category: 'Upload',
		event: 'File permanently deleted',
		metadata: { fileId, coupleId, keysDeleted: keysToDelete.length }
	});
}

// ─── Errors ────────────────────────────────────────────────────────────────

export class UploadError extends Error {
	constructor(
		public code: string,
		message: string
	) {
		super(message);
		this.name = 'UploadError';
	}
}

// ─── Server-side Upload Proxy ──────────────────────────────────────────────

export async function proxyUploadPart(
	coupleId: string,
	uploadSessionId: string,
	partNumber: number,
	chunk: Blob
): Promise<{ etag: string }> {
	const [session] = await db
		.select()
		.from(uploadSessions)
		.where(
			and(
				eq(uploadSessions.id, uploadSessionId),
				eq(uploadSessions.coupleId, coupleId),
				eq(uploadSessions.status, 'active')
			)
		)
		.limit(1);

	if (!session) {
		throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found or not active');
	}

	if (new Date() > session.expiresAt) {
		throw new UploadError('SESSION_EXPIRED', 'Upload session has expired');
	}

	const arrayBuffer = await chunk.arrayBuffer();
	const body = new Uint8Array(arrayBuffer);

	const { UploadPartCommand } = await import('@aws-sdk/client-s3');
	const command = new UploadPartCommand({
		Bucket: BUCKET,
		Key: session.key,
		PartNumber: partNumber,
		UploadId: session.r2UploadId,
		Body: body
	});

	let response;
	try {
		response = await r2.send(command);
	} catch (err) {
		const code = (err as { Code?: string; name?: string })?.Code ?? (err as { name?: string })?.name;
		if (code === 'NoSuchUpload') {
			throw new UploadError('SESSION_NOT_FOUND', 'Upload session not found or already cancelled');
		}
		throw err;
	}

	if (!response.ETag) {
		throw new UploadError('UPLOAD_FAILED', 'No ETag returned from R2');
	}

	logger.info({
		category: 'Upload',
		event: 'Part uploaded via proxy',
		metadata: { uploadSessionId, partNumber, partSize: body.length }
	});

	return { etag: response.ETag.replace(/"/g, '') };
}
