import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { marked } from 'marked';

export const GET: RequestHandler = async ({ params }) => {
	try {
		const [entry] = await db
			.select()
			.from(changelogEntries)
			.where(
				and(
					eq(changelogEntries.slug, params.slug),
					eq(changelogEntries.status, 'published')
				)
			)
			.limit(1);

		if (!entry) {
			return json({ error: 'Bejegyzés nem található' }, { status: 404 });
		}

		const renderedContent = entry.content ? (marked.parse(entry.content) as string) : null;

		return json({ entry: { ...entry, renderedContent } });
	} catch (e) {
		return json({ error: 'Szerver hiba' }, { status: 500 });
	}
};
