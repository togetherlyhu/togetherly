import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import {
	softDeleteFile,
	restoreFile,
	permanentDeleteFile,
	UploadError
} from '$lib/server/services/upload';

export const GET: RequestHandler = async ({ params, url, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const includeTrashed = url.searchParams.get('trashed') === 'true';

	const conditions = [
		eq(files.id, params.fileId),
		eq(files.coupleId, couple.id)
	];

	if (!includeTrashed) {
		conditions.push(isNull(files.deletedAt));
	}

	const [fileRecord] = await db
		.select()
		.from(files)
		.where(and(...conditions))
		.limit(1);

	if (!fileRecord) {
		return json({ error: 'File not found' }, { status: 404 });
	}

	return json(fileRecord);
};

export const DELETE: RequestHandler = async ({ params, url, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const permanent = url.searchParams.get('permanent') === 'true';

	try {
		if (permanent) {
			await permanentDeleteFile(couple.id, params.fileId);
		} else {
			await softDeleteFile(couple.id, params.fileId, participant.id);
		}
		return json({ success: true });
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ params, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		await restoreFile(couple.id, params.fileId);
		return json({ success: true });
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
