import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listCoupleFiles } from '$lib/server/services/upload';

export const GET: RequestHandler = async ({ url, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const entityType = url.searchParams.get('entityType') ?? undefined;
	const mimeType = url.searchParams.get('mime') ?? undefined;
	const page = Number(url.searchParams.get('page') ?? 1);
	const limit = Number(url.searchParams.get('limit') ?? 20);

	const result = await listCoupleFiles(couple.id, {
		entityType,
		mimeType,
		page,
		limit
	});

	return json(result);
};
