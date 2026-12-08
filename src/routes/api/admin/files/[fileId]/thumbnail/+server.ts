import { GetObjectCommand } from '@aws-sdk/client-s3';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { requirePermission } from '$lib/server/services/admin';
import { BUCKET, r2 } from '$lib/server/services/r2';

export const GET: RequestHandler = async ({ params, locals }) => {
	requirePermission(locals, 'content.view');

	const [file] = await db
		.select({
			coupleId: files.coupleId,
			storedKey: files.storedKey,
			mimeType: files.mimeType,
			uploadStatus: files.uploadStatus,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(eq(files.id, params.fileId), isNull(files.deletedAt)))
		.limit(1);

	const isImage = file?.mimeType.startsWith('image/') ?? false;
	const isVideo = file?.mimeType.startsWith('video/') ?? false;
	if (!file || file.uploadStatus !== 'completed' || (!isImage && !isVideo)) {
		return json({ error: 'Thumbnail not found' }, { status: 404 });
	}

	const processedKeys =
		file.processedKeys && typeof file.processedKeys === 'object'
			? (file.processedKeys as Record<string, unknown>)
			: null;
	let thumbKey: string | null = null;
	if (processedKeys) {
		for (const k of ['thumb', 'thumbnail', 'small', 'preview', 'poster']) {
			const v = processedKeys[k];
			if (typeof v === 'string' && v) {
				thumbKey = v;
				break;
			}
		}
		if (!thumbKey) {
			for (const [k, v] of Object.entries(processedKeys)) {
				if (typeof v === 'string' && /thumb/i.test(k)) {
					thumbKey = v;
					break;
				}
			}
		}
	}
	const conventionalVideoThumb = isVideo ? `processed/${file.coupleId}/${params.fileId}/video-thumb.jpg` : null;
	const thumbnailKey = thumbKey ?? (isImage ? file.storedKey : conventionalVideoThumb);
	if (!thumbnailKey) {
		return json({ error: 'Thumbnail not found' }, { status: 404 });
	}
	const contentType =
		thumbnailKey === file.storedKey
			? file.mimeType
			: thumbnailKey.endsWith('.jpg') || thumbnailKey.endsWith('.jpeg')
				? 'image/jpeg'
				: 'image/webp';

	const keysToTry = [thumbnailKey];
	if (isVideo && conventionalVideoThumb && conventionalVideoThumb !== thumbnailKey) {
		keysToTry.push(conventionalVideoThumb);
	}

	for (const key of keysToTry) {
		try {
			const result = await r2.send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
			if (!result.Body) continue;
			const ct =
				key === file.storedKey
					? file.mimeType
					: key.endsWith('.jpg') || key.endsWith('.jpeg')
						? 'image/jpeg'
						: key.endsWith('.png')
							? 'image/png'
							: 'image/webp';

			return new Response(result.Body.transformToWebStream(), {
				headers: {
					'Content-Type': ct,
					'Cache-Control': 'private, max-age=300',
					'X-Content-Type-Options': 'nosniff',
					...(result.ContentLength !== undefined
						? { 'Content-Length': String(result.ContentLength) }
						: {})
				}
			});
		} catch (error) {
			const code = (error as { name?: string; $metadata?: { httpStatusCode?: number } })?.name;
			const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
			if (code === 'NoSuchKey' || code === 'NotFound' || status === 404) {
				continue;
			}
			console.error('Admin file thumbnail error:', error);
			return json({ error: 'Failed to load thumbnail' }, { status: 502 });
		}
	}

	return json({ error: 'Thumbnail not found' }, { status: 404 });
};
