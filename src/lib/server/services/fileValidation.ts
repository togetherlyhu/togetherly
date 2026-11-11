import { GetObjectCommand } from '@aws-sdk/client-s3';
import { createHash } from 'node:crypto';
import { r2, BUCKET } from './r2';
import { logger } from './logging/logger';

// ─── MIME Magic Byte Signatures ────────────────────────────────────────────

const SIGNATURES: { mime: string; bytes: number[]; mask?: number[]; offset?: number }[] = [
	// JPEG
	{ mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
	// PNG
	{ mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
	// GIF
	{ mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
	// HEIC/HEIF (ftyp box)
	{ mime: 'image/heic', bytes: [0x00, 0x00, 0x00], offset: 4, mask: [0x00, 0x00, 0x00] },
	// MP4 (ftyp box)
	{ mime: 'video/mp4', bytes: [0x00, 0x00, 0x00], offset: 4, mask: [0x00, 0x00, 0x00] },
	// MOV (ftyp box)
	{ mime: 'video/quicktime', bytes: [0x00, 0x00, 0x00], offset: 4, mask: [0x00, 0x00, 0x00] }
];

// ftyp brand signatures for HEIC/MP4/MOV
const HEIC_BRANDS = ['heic', 'heix', 'mif1', 'msf1', 'hevc'];
const MP4_BRANDS = ['isom', 'iso2', 'iso3', 'iso4', 'iso5', 'iso6', 'avc1', 'mp41', 'mp42', 'msdh'];
const MOV_BRANDS = ['qt  ', 'mqt '];

// ─── MIME Validation ───────────────────────────────────────────────────────

export interface MimeValidationResult {
	valid: boolean;
	detectedMime: string;
	expectedMime: string;
	message?: string;
}

export async function validateMimeMagicBytes(
	sourceKey: string,
	expectedMime: string
): Promise<MimeValidationResult> {
	const buffer = await downloadFirstBytes(sourceKey, 16);

	if (!buffer || buffer.length < 8) {
		return {
			valid: false,
			detectedMime: 'unknown',
			expectedMime,
			message: 'File too small to validate'
		};
	}

	const detectedMime = detectMimeFromBytes(buffer);

	if (!detectedMime) {
		return {
			valid: false,
			detectedMime: 'unknown',
			expectedMime,
			message: 'Could not detect file type from magic bytes'
		};
	}

	if (detectedMime !== expectedMime) {
		return {
			valid: false,
			detectedMime,
			expectedMime,
			message: `MIME mismatch: expected ${expectedMime}, detected ${detectedMime}`
		};
	}

	return { valid: true, detectedMime, expectedMime };
}

function detectMimeFromBytes(buffer: Buffer): string | null {
	// Check JPEG
	if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
		return 'image/jpeg';
	}

	// Check PNG
	if (
		buffer[0] === 0x89 &&
		buffer[1] === 0x50 &&
		buffer[2] === 0x4e &&
		buffer[3] === 0x47 &&
		buffer[4] === 0x0d &&
		buffer[5] === 0x0a &&
		buffer[6] === 0x1a &&
		buffer[7] === 0x0a
	) {
		return 'image/png';
	}

	// Check GIF
	if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
		return 'image/gif';
	}

	// Check ftyp box (offset 4)
	if (
		buffer.length >= 12 &&
		buffer[4] === 0x66 &&
		buffer[5] === 0x74 &&
		buffer[6] === 0x79 &&
		buffer[7] === 0x70
	) {
		const brand = buffer.slice(8, 12).toString('ascii');

		if (HEIC_BRANDS.includes(brand)) return 'image/heic';
		if (MP4_BRANDS.includes(brand)) return 'video/mp4';
		if (MOV_BRANDS.includes(brand)) return 'video/quicktime';

		// Generic ISO base media
		if (MP4_BRANDS.some((b) => brand.startsWith(b.slice(0, 2)))) return 'video/mp4';
	}

	return null;
}

async function downloadFirstBytes(key: string, byteCount: number): Promise<Buffer | null> {
	try {
		const command = new GetObjectCommand({
			Bucket: BUCKET,
			Key: key,
			Range: `bytes=0-${byteCount - 1}`
		});

		const response = await r2.send(command);

		if (!response.Body) return null;

		const stream = response.Body.transformToWebStream();
		const reader = stream.getReader();
		const chunks: Uint8Array[] = [];
		let totalBytes = 0;

		while (totalBytes < byteCount) {
			const { done, value } = await reader.read();
			if (done) break;
			chunks.push(value);
			totalBytes += value.length;
		}

		reader.cancel();

		return Buffer.concat(chunks).slice(0, byteCount);
	} catch (err) {
		logger.warn({
			category: 'Upload',
			event: 'Failed to download magic bytes for validation',
			metadata: { key, error: String(err) }
		});
		return null;
	}
}

// ─── SHA-256 Checksum ──────────────────────────────────────────────────────

export async function computeFileChecksum(key: string): Promise<string> {
	const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
	const response = await r2.send(command);

	if (!response.Body) {
		throw new Error('Empty response body');
	}

	const hash = createHash('sha256');
	const stream = response.Body.transformToWebStream();
	const reader = stream.getReader();

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		hash.update(value);
	}

	return hash.digest('hex');
}

// ─── Virus Scanning (ClamAV) ──────────────────────────────────────────────

export interface VirusScanResult {
	clean: boolean;
	virus?: string;
	message?: string;
}

export async function scanForVirus(sourceKey: string): Promise<VirusScanResult> {
	try {
		const command = new GetObjectCommand({ Bucket: BUCKET, Key: sourceKey });
		const response = await r2.send(command);

		if (!response.Body) {
			return { clean: false, message: 'Empty file' };
		}

		const stream = response.Body.transformToWebStream();
		const reader = stream.getReader();
		const chunks: Uint8Array[] = [];

		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			chunks.push(value);
		}

		const buffer = Buffer.concat(chunks);

		const { execSync } = await import('node:child_process');
		const tmpPath = `/tmp/clamav_${Date.now()}`;

		const { writeFileSync, unlinkSync } = await import('node:fs');
		writeFileSync(tmpPath, buffer);

		try {
			const output = execSync(`clamdscan --no-summary ${tmpPath} 2>&1`, {
				timeout: 30000,
				encoding: 'utf-8'
			});

			if (output.includes('OK')) {
				return { clean: true };
			}

			const virusMatch = output.match(/: (.+?) FOUND/);
			return {
				clean: false,
				virus: virusMatch?.[1] ?? 'Unknown virus',
				message: output.trim()
			};
		} finally {
			try {
				unlinkSync(tmpPath);
			} catch {
				// ignore
			}
		}
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);

		if (message.includes('clamdscan') || message.includes('ENOENT')) {
			logger.warn({
				category: 'Upload',
				event: 'ClamAV not available, skipping virus scan',
				metadata: { key: sourceKey }
			});
			return { clean: true, message: 'Virus scanning not available' };
		}

		return { clean: false, message: `Scan error: ${message}` };
	}
}
