import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDownloadUrl, UploadError } from '$lib/server/services/upload';

export const GET: RequestHandler = async ({ params, url, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const variant = url.searchParams.get('variant') ?? undefined;
		const download = url.searchParams.has('download');

		const result = await getDownloadUrl(couple.id, params.fileId, variant, download);

		return json(result);
	} catch (err) {
		if (err instanceof UploadError) {
			return json({ error: err.message, code: err.code }, { status: 400 });
		}
		console.error('Download URL error:', err);
		return json({ error: 'Internal server error' }, { status: 500 });
	}
};
