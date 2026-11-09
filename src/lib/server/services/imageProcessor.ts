import sharp, { type FitEnum } from 'sharp';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { r2, BUCKET } from './r2';
import { logger } from './logging/logger';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface ImageMetadata {
	width: number;
	height: number;
	aspectRatio: number;
}

export interface ProcessedImageVariants {
	thumb: string;
	small: string;
	medium: string;
	large: string;
	blur: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────

const VARIANTS: Record<string, { width: number; height: number; fit: keyof FitEnum; quality: number }> = {
	thumb: { width: 150, height: 150, fit: 'cover', quality: 80 },
	small: { width: 400, height: 400, fit: 'inside', quality: 80 },
	medium: { width: 800, height: 800, fit: 'inside', quality: 80 },
	large: { width: 1600, height: 1600, fit: 'inside', quality: 80 },
	blur: { width: 20, height: 20, fit: 'contain', quality: 20 }
};

// ─── Helpers ───────────────────────────────────────────────────────────────

async function downloadFromR2(key: string): Promise<Buffer> {
	const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
	const response = await r2.send(command);

	if (!response.Body) {
		throw new Error(`Empty response body for key: ${key}`);
	}

	const chunks: Uint8Array[] = [];
	const stream = response.Body.transformToWebStream();
	const reader = stream.getReader();

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
	}

	return Buffer.concat(chunks);
}

async function uploadToR2(key: string, buffer: Buffer, contentType: string): Promise<void> {
	const command = new PutObjectCommand({
		Bucket: BUCKET,
		Key: key,
		Body: buffer,
		ContentType: contentType
	});
	await r2.send(command);
}

// ─── Image Processing ──────────────────────────────────────────────────────

export async function getImageMetadata(sourceKey: string): Promise<ImageMetadata> {
	const buffer = await downloadFromR2(sourceKey);
	const metadata = await sharp(buffer).metadata();

	const width = metadata.width ?? 0;
	const height = metadata.height ?? 0;
	const aspectRatio = height > 0 ? width / height : 1;

	return { width, height, aspectRatio };
}

export async function processImage(
	sourceKey: string,
	destPrefix: string
): Promise<{ variants: ProcessedImageVariants; metadata: ImageMetadata }> {
	logger.info({
		category: 'Processing',
		event: 'Image processing started',
		metadata: { sourceKey, destPrefix }
	});

	const buffer = await downloadFromR2(sourceKey);
	const sharpInstance = sharp(buffer);
	const metadata = await sharpInstance.metadata();

	const width = metadata.width ?? 0;
	const height = metadata.height ?? 0;
	const aspectRatio = height > 0 ? width / height : 1;

	const variantEntries = Object.entries(VARIANTS);
	const processedBuffers = await Promise.all(
		variantEntries.map(async ([name, opts]) => {
			const pipeline = sharpInstance.clone();

			if (name === 'blur') {
				const blurred = await pipeline
					.resize(opts.width, opts.height, { fit: opts.fit })
					.webp({ quality: opts.quality })
					.toBuffer();
				return { name, buffer: blurred };
			}

			const resized = await pipeline
				.resize(opts.width, opts.height, { fit: opts.fit })
				.webp({ quality: opts.quality })
				.toBuffer();

			return { name, buffer: resized };
		})
	);

	const variants: Record<string, string> = {};

	await Promise.all(
		processedBuffers.map(async ({ name, buffer: imgBuffer }) => {
			const key = `${destPrefix}/${name}.webp`;
			await uploadToR2(key, imgBuffer, 'image/webp');
			variants[name] = key;
		})
	);

	const result: ProcessedImageVariants = {
		thumb: variants.thumb,
		small: variants.small,
		medium: variants.medium,
		large: variants.large,
		blur: variants.blur
	};

	logger.info({
		category: 'Processing',
		event: 'Image processing completed',
		metadata: { sourceKey, destPrefix, width, height }
	});

	return {
		variants: result,
		metadata: { width, height, aspectRatio }
	};
}

// ─── HEIC Conversion ───────────────────────────────────────────────────────

export async function convertHeicToJpeg(sourceKey: string): Promise<Buffer> {
	const buffer = await downloadFromR2(sourceKey);

	return sharp(buffer)
		.jpeg({ quality: 90 })
		.toBuffer();
}
