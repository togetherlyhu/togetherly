import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { initMultipartUpload, UploadError } from '$lib/server/services/upload';
import { checkRateLimit } from '$lib/server/services/rateLimit';
import { config } from '$lib/server/config/env';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const rateLimitKey = `upload_init:${couple.id}`;
	if (!checkRateLimit(rateLimitKey, config.upload.rateLimitPerMinute, 60_000)) {
		return json({ error: 'Rate limit exceeded. Try again shortly.' }, { status: 429 });
	}

	try {
		const body = await request.json();
		const { fileName, fileSize, mimeType, entityType, entityId } = body;

		if (!fileName || typeof fileName !== 'string') {
			return json({ error: 'fileName is required' }, { status: 400 });
		}
		if (!fileSize || typeof fileSize !== 'number' || fileSize <= 0) {
			return json({ error: 'fileSize must be a positive number' }, { status: 400 });
		}
		if (!mimeType || typeof mimeType !== 'string') {
			return json({ error: 'mimeType is required' }, { status: 400 });
		}
		if (!entityType || typeof entityType !== 'string') {
			return json({ error: 'entityType is required' }, { status: 400 });
		}

		const result = await initMultipartUpload(couple.id, participant.id, {
			fileName,
			fileSize,
			mimeType,
			entityType,
			entityId
		});

		return json(result);
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Upload init error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
