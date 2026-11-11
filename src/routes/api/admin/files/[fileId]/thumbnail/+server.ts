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
			storedKey: files.storedKey,
			mimeType: files.mimeType,
			uploadStatus: files.uploadStatus,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(and(eq(files.id, params.fileId), isNull(files.deletedAt)))
		.limit(1);

	if (!file || file.uploadStatus !== 'completed' || !file.mimeType.startsWith('image/')) {
		return json({ error: 'Thumbnail not found' }, { status: 404 });
	}

	const processedKeys = file.processedKeys;
	const thumbKey =
		processedKeys &&
		typeof processedKeys === 'object' &&
		'thumb' in processedKeys &&
		typeof processedKeys.thumb === 'string'
			? processedKeys.thumb
			: null;
	const thumbnailKey = thumbKey ?? file.storedKey;
	const contentType =
		thumbnailKey === file.storedKey
			? file.mimeType
			: thumbnailKey.endsWith('.jpg') || thumbnailKey.endsWith('.jpeg')
				? 'image/jpeg'
				: 'image/webp';

	try {
		const result = await r2.send(new GetObjectCommand({ Bucket: BUCKET, Key: thumbnailKey }));
		if (!result.Body) {
			return json({ error: 'Thumbnail is empty' }, { status: 502 });
		}

		return new Response(result.Body.transformToWebStream(), {
			headers: {
				'Content-Type': contentType,
				'Cache-Control': 'private, max-age=300',
				'X-Content-Type-Options': 'nosniff',
				...(result.ContentLength !== undefined
					? { 'Content-Length': String(result.ContentLength) }
					: {})
			}
		});
	} catch (error) {
		console.error('Admin file thumbnail error:', error);
		return json({ error: 'Failed to load thumbnail' }, { status: 502 });
	}
};
