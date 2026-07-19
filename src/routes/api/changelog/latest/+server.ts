import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { marked } from 'marked';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const limit = Math.min(20, Math.max(1, parseInt(url.searchParams.get('limit') ?? '5', 10)));

		const entries = await db
			.select()
			.from(changelogEntries)
			.where(eq(changelogEntries.status, 'published'))
			.orderBy(desc(changelogEntries.publishedAt))
			.limit(limit);

		const entriesWithContent = entries.map((entry) => ({
			...entry,
			renderedContent: entry.content ? (marked.parse(entry.content) as string) : null
		}));

		return json({ entries: entriesWithContent });
	} catch (e) {
		return json({ error: 'Szerver hiba', entries: [] }, { status: 500 });
	}
};
