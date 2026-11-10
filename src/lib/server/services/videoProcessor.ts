import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, unlink, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { r2, BUCKET } from './r2';
import { logger } from './logging/logger';

const execFileAsync = promisify(execFile);

// ─── Types ─────────────────────────────────────────────────────────────────

export interface VideoMetadata {
	width: number;
	height: number;
	duration: number;
	aspectRatio: number;
}

export interface ProcessedVideoVariants {
	thumbnail: string;
	transcoded: string;
}

// ─── Helpers ───────────────────────────────────────────────────────────────

async function downloadFromR2(key: string, destPath: string): Promise<void> {
	const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
	const response = await r2.send(command);

	if (!response.Body) {
		throw new Error(`Empty response body for key: ${key}`);
	}

	const stream = response.Body.transformToWebStream();
	const reader = stream.getReader();
	const chunks: Uint8Array[] = [];

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		chunks.push(value);
	}

	await writeFile(destPath, Buffer.concat(chunks));
}

async function uploadToR2(key: string, filePath: string, contentType: string): Promise<void> {
	const buffer = await readFile(filePath);
	const command = new PutObjectCommand({
		Bucket: BUCKET,
		Key: key,
		Body: buffer,
		ContentType: contentType
	});
	await r2.send(command);
}

async function probeVideo(filePath: string): Promise<VideoMetadata> {
	const { stdout } = await execFileAsync('ffprobe', [
		'-v',
		'quiet',
		'-print_format',
		'json',
		'-show_format',
		'-show_streams',
		filePath
	]);

	const probe = JSON.parse(stdout);
	const videoStream = probe.streams?.find((s: { codec_type: string }) => s.codec_type === 'video');
	const format = probe.format;

	if (!videoStream) {
		throw new Error('No video stream found');
	}

	const width = videoStream.width ?? 0;
	const height = videoStream.height ?? 0;
	const duration = parseFloat(format?.duration ?? '0');
	const aspectRatio = height > 0 ? width / height : 1;

	return { width, height, duration, aspectRatio };
}

// ─── Video Processing ──────────────────────────────────────────────────────

export async function getVideoMetadata(sourceKey: string): Promise<VideoMetadata> {
	let tmpDir: string | null = null;

	try {
		tmpDir = await mkdtemp(join(tmpdir(), 'video-meta-'));
		const inputPath = join(tmpDir, 'input');
		await downloadFromR2(sourceKey, inputPath);
		return await probeVideo(inputPath);
	} finally {
		if (tmpDir) {
			await cleanupDir(tmpDir);
		}
	}
}

export async function processVideo(
	sourceKey: string,
	destPrefix: string
): Promise<{ variants: ProcessedVideoVariants; metadata: VideoMetadata }> {
	logger.info({
		category: 'Processing',
		event: 'Video processing started',
		metadata: { sourceKey, destPrefix }
	});

	let tmpDir: string | null = null;

	try {
		tmpDir = await mkdtemp(join(tmpdir(), 'video-proc-'));
		const inputPath = join(tmpDir, 'input');
		const thumbPath = join(tmpDir, 'thumb.jpg');
		const transcodePath = join(tmpDir, 'transcoded.mp4');

		await downloadFromR2(sourceKey, inputPath);

		const metadata = await probeVideo(inputPath);

		await Promise.all([
			extractThumbnail(inputPath, thumbPath, metadata),
			transcodeVideo(inputPath, transcodePath)
		]);

		const thumbKey = `${destPrefix}/video-thumb.jpg`;
		const transcodeKey = `${destPrefix}/video-transcoded.mp4`;

		await Promise.all([
			uploadToR2(thumbKey, thumbPath, 'image/jpeg'),
			uploadToR2(transcodeKey, transcodePath, 'video/mp4')
		]);

		const variants: ProcessedVideoVariants = {
			thumbnail: thumbKey,
			transcoded: transcodeKey
		};

		logger.info({
			category: 'Processing',
			event: 'Video processing completed',
			metadata: {
				sourceKey,
				destPrefix,
				duration: metadata.duration,
				width: metadata.width,
				height: metadata.height
			}
		});

		return { variants, metadata };
	} finally {
		if (tmpDir) {
			await cleanupDir(tmpDir);
		}
	}
}

// ─── FFmpeg Operations ─────────────────────────────────────────────────────

async function extractThumbnail(
	inputPath: string,
	outputPath: string,
	metadata: VideoMetadata
): Promise<void> {
	const seekTime = metadata.duration > 2 ? Math.min(1, metadata.duration / 4) : 0;

	await execFileAsync('ffmpeg', [
		'-y',
		'-ss',
		String(seekTime),
		'-i',
		inputPath,
		'-vframes',
		'1',
		'-vf',
		'scale=800:-1',
		'-q:v',
		'2',
		outputPath
	]);
}

async function transcodeVideo(inputPath: string, outputPath: string): Promise<void> {
	await execFileAsync('ffmpeg', [
		'-y',
		'-i',
		inputPath,
		'-c:v',
		'libx264',
		'-preset',
		'fast',
		'-crf',
		'23',
		'-c:a',
		'aac',
		'-b:a',
		'128k',
		'-movflags',
		'+faststart',
		outputPath
	]);
}

async function cleanupDir(dirPath: string): Promise<void> {
	try {
		const { readdir } = await import('node:fs/promises');
		const files = await readdir(dirPath);
		await Promise.all(files.map((f) => unlink(join(dirPath, f))));
		const { rmdir } = await import('node:fs/promises');
		await rmdir(dirPath);
	} catch {
		// best effort cleanup
	}
}
