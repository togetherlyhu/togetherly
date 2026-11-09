import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cancelMultipartUpload, UploadError } from '$lib/server/services/upload';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { uploadSessionId } = body;

		if (!uploadSessionId || typeof uploadSessionId !== 'string') {
			return json({ error: 'uploadSessionId is required' }, { status: 400 });
		}

		await cancelMultipartUpload(couple.id, uploadSessionId);

		return json({ success: true });
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Upload cancel error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
