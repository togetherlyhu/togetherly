import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listTrashedFiles } from '$lib/server/services/upload';

export const GET: RequestHandler = async ({ locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const files = await listTrashedFiles(couple.id);

	return json({ files });
};
