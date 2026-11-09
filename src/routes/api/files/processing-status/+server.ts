import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, inArray, isNull } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const body = await request.json();
	const { fileIds } = body;

	if (!Array.isArray(fileIds) || fileIds.length === 0) {
		return json({ error: 'fileIds array is required' }, { status: 400 });
	}

	const limitedIds = fileIds.slice(0, 50);

	const results = await db
		.select({
			id: files.id,
			processingStatus: files.processingStatus,
			processingError: files.processingError,
			processedKeys: files.processedKeys
		})
		.from(files)
		.where(
			and(
				eq(files.coupleId, couple.id),
				inArray(files.id, limitedIds),
				isNull(files.deletedAt)
			)
		);

	return json({ files: results });
};
