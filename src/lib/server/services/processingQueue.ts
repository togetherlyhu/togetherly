import PQueue from 'p-queue';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { processImage, getImageMetadata } from './imageProcessor';
import { processVideo, getVideoMetadata } from './videoProcessor';
import { logger } from './logging/logger';

// ─── Queue ─────────────────────────────────────────────────────────────────

export const processingQueue = new PQueue({
	concurrency: 2,
	timeout: 10 * 60 * 1000 // 10 minutes per job
});

// ─── Helpers ───────────────────────────────────────────────────────────────

const IMAGE_MIME_PREFIXES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];
const VIDEO_MIME_PREFIXES = ['video/mp4', 'video/quicktime'];

function isImage(mimeType: string): boolean {
	return IMAGE_MIME_PREFIXES.some((p) => mimeType.startsWith(p));
}

function isVideo(mimeType: string): boolean {
	return VIDEO_MIME_PREFIXES.some((p) => mimeType.startsWith(p));
}

function getProcessedPrefix(coupleId: string, fileId: string): string {
	return `processed/${coupleId}/${fileId}`;
}

// ─── Job Dispatch ──────────────────────────────────────────────────────────

export function enqueueProcessing(fileId: string): void {
	processingQueue.add(() => processFile(fileId)).catch((err) => {
		logger.error({
			category: 'Processing',
			event: 'Unhandled processing error',
			metadata: { fileId, error: String(err) }
		});
	});
}

// ─── File Processing ───────────────────────────────────────────────────────

async function processFile(fileId: string): Promise<void> {
	const [fileRecord] = await db
		.select()
		.from(files)
		.where(eq(files.id, fileId))
		.limit(1);

	if (!fileRecord) {
		logger.warn({
			category: 'Processing',
			event: 'File not found for processing',
			metadata: { fileId }
		});
		return;
	}

	if (fileRecord.processingStatus === 'completed') {
		return;
	}

	await db
		.update(files)
		.set({ processingStatus: 'processing', updatedAt: new Date() })
		.where(eq(files.id, fileId));

	try {
		const destPrefix = getProcessedPrefix(fileRecord.coupleId, fileId);

		if (isImage(fileRecord.mimeType)) {
			await processImageFile(fileRecord, destPrefix);
		} else if (isVideo(fileRecord.mimeType)) {
			await processVideoFile(fileRecord, destPrefix);
		} else {
			await db
				.update(files)
				.set({
					processingStatus: 'completed',
					processingError: null,
					updatedAt: new Date()
				})
				.where(eq(files.id, fileId));
		}
	} catch (err) {
		const errorMessage = err instanceof Error ? err.message : String(err);

		logger.error({
			category: 'Processing',
			event: 'File processing failed',
			metadata: { fileId, error: errorMessage }
		});

		await db
			.update(files)
			.set({
				processingStatus: 'failed',
				processingError: errorMessage,
				updatedAt: new Date()
			})
			.where(eq(files.id, fileId));
	}
}

async function processImageFile(
	fileRecord: { id: string; coupleId: string; mimeType: string; storedKey: string },
	destPrefix: string
): Promise<void> {
	const isHeic =
		fileRecord.mimeType === 'image/heic' || fileRecord.mimeType === 'image/heif';

	if (isHeic) {
		const metadata = await getImageMetadata(fileRecord.storedKey);

		await db
			.update(files)
			.set({
				width: metadata.width,
				height: metadata.height,
				aspectRatio: metadata.aspectRatio,
				updatedAt: new Date()
			})
			.where(eq(files.id, fileRecord.id));
	}

	const { variants, metadata } = await processImage(fileRecord.storedKey, destPrefix);

	await db
		.update(files)
		.set({
			processingStatus: 'completed',
			processingError: null,
			processedKeys: variants,
			width: metadata.width,
			height: metadata.height,
			aspectRatio: metadata.aspectRatio,
			updatedAt: new Date()
		})
		.where(eq(files.id, fileRecord.id));

	logger.info({
		category: 'Processing',
		event: 'Image processing finished',
		metadata: {
			fileId: fileRecord.id,
			width: metadata.width,
			height: metadata.height
		}
	});
}

async function processVideoFile(
	fileRecord: { id: string; coupleId: string; mimeType: string; storedKey: string },
	destPrefix: string
): Promise<void> {
	const { variants, metadata } = await processVideo(fileRecord.storedKey, destPrefix);

	await db
		.update(files)
		.set({
			processingStatus: 'completed',
			processingError: null,
			processedKeys: variants,
			width: metadata.width,
			height: metadata.height,
			aspectRatio: metadata.aspectRatio,
			duration: metadata.duration,
			updatedAt: new Date()
		})
		.where(eq(files.id, fileRecord.id));

	logger.info({
		category: 'Processing',
		event: 'Video processing finished',
		metadata: {
			fileId: fileRecord.id,
			width: metadata.width,
			height: metadata.height,
			duration: metadata.duration
		}
	});
}
