import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { proxyUploadPart, UploadError } from '$lib/server/services/upload';

export const POST: RequestHandler = async ({ request, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const formData = await request.formData();
		const uploadSessionId = formData.get('uploadSessionId') as string;
		const partNumber = Number(formData.get('partNumber'));
		const chunk = formData.get('chunk') as Blob;

		if (!uploadSessionId) {
			return json({ error: 'uploadSessionId is required' }, { status: 400 });
		}
		if (!partNumber || partNumber < 1) {
			return json({ error: 'partNumber is required' }, { status: 400 });
		}
		if (!chunk || chunk.size === 0) {
			return json({ error: 'chunk is required' }, { status: 400 });
		}

		const result = await proxyUploadPart(couple.id, uploadSessionId, partNumber, chunk);

		return json(result);
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Proxy upload error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
