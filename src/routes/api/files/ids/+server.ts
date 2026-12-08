import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { files } from '$lib/server/db/schema';
import { eq, and, isNull, sql } from 'drizzle-orm';

const VALID_FILTERS = new Set(['all', 'images', 'videos']);

export const GET: RequestHandler = async ({ url, locals }) => {
	const participant = locals.participant;
	const couple = locals.couple;

	if (!participant || !couple) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const filter = url.searchParams.get('filter') ?? 'all';
	if (!VALID_FILTERS.has(filter)) {
		return json({ error: 'Invalid filter' }, { status: 400 });
	}

	const conditions = [
		eq(files.coupleId, couple.id),
		eq(files.uploadStatus, 'completed'),
		isNull(files.deletedAt),
		sql`${files.entityType} NOT IN ('avatar', 'couple_banner')`
	];

	if (filter === 'images') {
		conditions.push(sql`${files.mimeType} LIKE 'image/%'`);
	} else if (filter === 'videos') {
		conditions.push(sql`${files.mimeType} LIKE 'video/%'`);
	}

	const rows = await db
		.select({ id: files.id })
		.from(files)
		.where(and(...conditions))
		.orderBy(files.createdAt);

	return json({ ids: rows.map((r) => r.id) });
};
