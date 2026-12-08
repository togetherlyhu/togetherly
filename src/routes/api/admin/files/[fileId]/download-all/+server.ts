import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { requirePermission } from '$lib/server/services/admin';
import { BUCKET, r2 } from '$lib/server/services/r2';

const MAX_ZIP32_VALUE = 0xfffffffe;
const MAX_ZIP_ENTRIES = 0xfffe;

function sanitizeName(name: string): string {
	const sanitized = name
		.replace(/[\u0000-\u001f\u007f\\/:*?"<>|]+/g, '_')
		.replace(/\s+/g, ' ')
		.replace(/^\.+|\.+$/g, '')
		.trim();
	return sanitized && sanitized !== '..' ? sanitized : 'file';
}

function extForKey(key: string, fallbackMime: string): string {
	const match = key.toLowerCase().match(/\.([a-z0-9]{1,12})$/);
	if (match) return `.${match[1]}`;
	if (fallbackMime === 'image/webp') return '.webp';
	if (fallbackMime === 'image/jpeg') return '.jpg';
	if (fallbackMime === 'image/png') return '.png';
	if (fallbackMime === 'video/mp4') return '.mp4';
	return '';
}

function isMissingObject(error: unknown): boolean {
	if (!error || typeof error !== 'object') return false;
	const candidate = error as {
		name?: unknown;
		$metadata?: { httpStatusCode?: unknown };
	};
	return (
		candidate.name === 'NoSuchKey' ||
		candidate.name === 'NotFound' ||
		candidate.$metadata?.httpStatusCode === 404
	);
}

class Crc32 {
	private crc = ~0 >>> 0;

	update(chunk: Uint8Array) {
		let value = this.crc;
		for (const byte of chunk) {
			value ^= byte;
			for (let bit = 0; bit < 8; bit++) {
				value = (value >>> 1) ^ (0xedb88320 & -(value & 1));
			}
		}
		this.crc = value;
	}

	digest() {
		return (~this.crc) >>> 0;
	}
}

function dosDateTime(date: Date) {
	const year = Math.max(1980, date.getFullYear());
	const dosTime =
		((date.getHours() & 31) << 11) |
		((date.getMinutes() & 63) << 5) |
		(Math.floor(date.getSeconds() / 2) & 31);
	const dosDate =
		(((year - 1980) & 127) << 9) |
		(((date.getMonth() + 1) & 15) << 5) |
		(date.getDate() & 31);
	return { dosTime, dosDate };
}

function u16(value: number) {
	const bytes = new Uint8Array(2);
	new DataView(bytes.buffer).setUint16(0, value & 0xffff, true);
	return bytes;
}

function u32(value: number) {
	const bytes = new Uint8Array(4);
	new DataView(bytes.buffer).setUint32(0, value >>> 0, true);
	return bytes;
}

function strBytes(value: string) {
	return new TextEncoder().encode(value);
}

function concatenate(parts: Uint8Array[]) {
	const length = parts.reduce((total, part) => total + part.length, 0);
	const output = new Uint8Array(length);
	let offset = 0;
	for (const part of parts) {
		output.set(part, offset);
		offset += part.length;
	}
	return output;
}

type ZipEntry = {
	nameBytes: Uint8Array;
	key: string;
	size: number;
	crc: number;
	offset: number;
	dosTime: number;
	dosDate: number;
};

async function* streamObject(key: string): AsyncGenerator<Uint8Array> {
	const response = await r2.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
	if (!response.Body) throw new Error(`Storage object has no body: ${key}`);

	const reader = response.Body.transformToWebStream().getReader();
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (value) yield value;
		}
	} finally {
		reader.releaseLock();
	}
}

export const GET: RequestHandler = async ({ params, locals }) => {
	requirePermission(locals, 'content.view');

	const [file] = await db
		.select({
			id: files.id,
			storedKey: files.storedKey,
			originalName: files.originalName,
			mimeType: files.mimeType,
			uploadStatus: files.uploadStatus,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(eq(files.id, params.fileId), isNull(files.deletedAt)))
		.limit(1);

	if (!file || file.uploadStatus !== 'completed') {
		throw error(404, 'File not found');
	}

	const processed =
		file.processedKeys && typeof file.processedKeys === 'object'
			? (file.processedKeys as Record<string, unknown>)
			: {};
	const base = sanitizeName(file.originalName.replace(/\.[^.]+$/, ''));
	const originalExtension =
		file.originalName.match(/\.([a-z0-9]{1,12})$/i)?.[0] ??
		extForKey(file.storedKey, file.mimeType);
	const candidates = [
		{
			name: `original/${base}${originalExtension}`,
			key: file.storedKey,
			required: true
		},
		...Object.entries(processed).flatMap(([variant, key]) =>
			typeof key === 'string' && key
				? [
						{
							name: `processed/${base}-${sanitizeName(variant)}${extForKey(key, file.mimeType)}`,
							key,
							required: false
						}
					]
				: []
		)
	];

	if (candidates.length > MAX_ZIP_ENTRIES) {
		throw error(400, 'Too many file versions to create a ZIP archive');
	}

	const entries: ZipEntry[] = [];
	let totalArchiveBytes = 22;
	for (const candidate of candidates) {
		let head;
		try {
			head = await r2.send(new HeadObjectCommand({ Bucket: BUCKET, Key: candidate.key }));
		} catch (cause) {
			if (isMissingObject(cause) && !candidate.required) continue;
			if (isMissingObject(cause)) throw error(404, 'Original file is missing from storage');
			throw cause;
		}

		const size = head.ContentLength;
		const nameBytes = strBytes(candidate.name);
		if (!Number.isSafeInteger(size) || size === undefined || size < 0) {
			throw error(502, 'Could not determine the size of a stored file');
		}
		if (size > MAX_ZIP32_VALUE || nameBytes.length > 0xffff) {
			throw error(400, 'A file is too large to include in a ZIP archive');
		}

		totalArchiveBytes += size + 30 + nameBytes.length + 16 + 46 + nameBytes.length;
		if (totalArchiveBytes > MAX_ZIP32_VALUE) {
			throw error(400, 'The ZIP archive would exceed the supported size limit');
		}
		entries.push({
			nameBytes,
			key: candidate.key,
			size,
			crc: 0,
			offset: 0,
			dosTime: 0,
			dosDate: 0
		});
	}

	if (entries.length === 0) {
		throw error(404, 'No files are available to add to the ZIP archive');
	}

	const { dosTime, dosDate } = dosDateTime(new Date());
	const zipName = `${base}-all-versions.zip`;
	const zipStream = new ReadableStream<Uint8Array>({
		async start(controller) {
			let offset = 0;
			const push = (chunk: Uint8Array) => {
				if (offset + chunk.length > MAX_ZIP32_VALUE) {
					throw new Error('ZIP archive exceeds the supported ZIP32 size');
				}
				controller.enqueue(chunk);
				offset += chunk.length;
			};

			try {
				for (const entry of entries) {
					entry.offset = offset;
					entry.dosTime = dosTime;
					entry.dosDate = dosDate;

					push(
						concatenate([
							u32(0x04034b50),
							u16(20),
							u16(0x0808),
							u16(0),
							u16(dosTime),
							u16(dosDate),
							u32(0),
							u32(0),
							u32(0),
							u16(entry.nameBytes.length),
							u16(0),
							entry.nameBytes
						])
					);

					const crc = new Crc32();
					let size = 0;
					for await (const chunk of streamObject(entry.key)) {
						size += chunk.length;
						if (size > entry.size) throw new Error('Storage object changed during ZIP download');
						crc.update(chunk);
						push(chunk);
					}
					if (size !== entry.size) throw new Error('Storage object changed during ZIP download');
					entry.crc = crc.digest();

					push(
						concatenate([
							u32(0x08074b50),
							u32(entry.crc),
							u32(entry.size),
							u32(entry.size)
						])
					);
				}

				const centralOffset = offset;
				for (const entry of entries) {
					push(
						concatenate([
							u32(0x02014b50),
							u16(20),
							u16(20),
							u16(0x0808),
							u16(0),
							u16(entry.dosTime),
							u16(entry.dosDate),
							u32(entry.crc),
							u32(entry.size),
							u32(entry.size),
							u16(entry.nameBytes.length),
							u16(0),
							u16(0),
							u16(0),
							u16(0),
							u32(0),
							u32(entry.offset),
							entry.nameBytes
						])
					);
				}
				const centralSize = offset - centralOffset;
				push(
					concatenate([
						u32(0x06054b50),
						u16(0),
						u16(0),
						u16(entries.length),
						u16(entries.length),
						u32(centralSize),
						u32(centralOffset),
						u16(0)
					])
				);
				controller.close();
			} catch (cause) {
				controller.error(cause);
			}
		}
	});

	const fallbackZipName = zipName.replace(/[^A-Za-z0-9._-]/g, '_');
	const encodedZipName = encodeURIComponent(zipName).replace(/[!'()*]/g, (character) =>
		`%${character.charCodeAt(0).toString(16).toUpperCase()}`
	);
	return new Response(zipStream, {
		headers: {
			'Content-Type': 'application/zip',
			'Content-Disposition': `attachment; filename="${fallbackZipName}"; filename*=UTF-8''${encodedZipName}`,
			'Cache-Control': 'private, no-store',
			'X-Content-Type-Options': 'nosniff'
		}
	});
};
