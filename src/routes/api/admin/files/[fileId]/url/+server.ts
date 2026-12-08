import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDownloadUrl, UploadError } from '$lib/server/services/upload';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { requirePermission } from '$lib/server/services/admin';

export const GET: RequestHandler = async ({ params, url, locals }) => {
	requirePermission(locals, 'content.view');

	const [file] = await db
		.select({ coupleId: files.coupleId })
		.from(files)
		.where(and(eq(files.id, params.fileId), isNull(files.deletedAt)))
		.limit(1);

	if (!file) {
		return json({ error: 'File not found' }, { status: 404 });
	}

	try {
		const variant = url.searchParams.get('variant') ?? undefined;
		const download = url.searchParams.get('download') === '1' || url.searchParams.get('download') === 'true';
		const result = await getDownloadUrl(file.coupleId, params.fileId, variant, download, false);
		return json(result);
	} catch (error) {
		if (error instanceof UploadError) {
			return json({ error: error.message, code: error.code }, { status: 404 });
		}
		console.error('Admin file preview URL error:', error);
		return json({ error: 'Failed to open file' }, { status: 500 });
	}
};
