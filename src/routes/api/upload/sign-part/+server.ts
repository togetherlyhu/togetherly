import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { signPart, UploadError } from '$lib/server/services/upload';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = await request.json();
		const { uploadSessionId, partNumber } = body;

		if (!uploadSessionId || typeof uploadSessionId !== 'string') {
			return json({ error: 'uploadSessionId is required' }, { status: 400 });
		}
		if (!partNumber || typeof partNumber !== 'number') {
			return json({ error: 'partNumber is required' }, { status: 400 });
		}

		const result = await signPart(couple.id, uploadSessionId, partNumber);

		return json(result);
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Sign part error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
