import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { christmasContent } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const now = new Date();
	const rows = await db
		.select({
			title: christmasContent.title,
			body: christmasContent.body,
			startsAt: christmasContent.startsAt,
			endsAt: christmasContent.endsAt
		})
		.from(christmasContent)
		.where(and(eq(christmasContent.type, 'surprise'), eq(christmasContent.status, 'published')));
	const available = rows.filter(
		(row) => (!row.startsAt || row.startsAt <= now) && (!row.endsAt || row.endsAt >= now)
	);
	if (available.length === 0) return json({ surprise: null });
	const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
	const selected = available[seed % available.length];
	return json({
		surprise: { title: selected.title, body: selected.body }
	});
};
