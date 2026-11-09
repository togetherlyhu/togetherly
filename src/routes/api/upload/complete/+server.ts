import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { completeMultipartUpload, UploadError } from '$lib/server/services/upload';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { uploadSessionId, parts } = body;

		if (!uploadSessionId || typeof uploadSessionId !== 'string') {
			return json({ error: 'uploadSessionId is required' }, { status: 400 });
		}
		if (!Array.isArray(parts) || parts.length === 0) {
			return json({ error: 'parts array is required and must not be empty' }, { status: 400 });
		}

		for (const part of parts) {
			if (!part.partNumber || !part.etag) {
				return json(
					{ error: 'Each part must have partNumber and etag' },
					{ status: 400 }
				);
			}
		}

		const result = await completeMultipartUpload(couple.id, {
			uploadSessionId,
			parts
		});

		return json(result);
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Upload complete error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
