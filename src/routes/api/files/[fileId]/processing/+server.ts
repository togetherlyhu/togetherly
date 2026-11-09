import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, isNull } from 'drizzle-orm';

export const GET: RequestHandler = async ({ params, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const [fileRecord] = await db
		.select({
			id: files.id,
			processingStatus: files.processingStatus,
			processingError: files.processingError,
			processedKeys: files.processedKeys,
			width: files.width,
			height: files.height,
			duration: files.duration
		})
		.from(files)
		.where(
			and(
				eq(files.id, params.fileId),
				eq(files.coupleId, couple.id),
				isNull(files.deletedAt)
			)
		)
		.limit(1);

	if (!fileRecord) {
		return json({ error: 'File not found' }, { status: 404 });
	}

	return json(fileRecord);
};
