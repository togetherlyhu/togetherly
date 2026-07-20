import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { marked } from 'marked';

const PAGE_SIZE = 10;

export const load: PageServerLoad = async ({ url: _url, locals }) => {
	const entries = await db
		.select()
		.from(changelogEntries)
		.where(eq(changelogEntries.status, 'published'))
		.orderBy(desc(changelogEntries.publishedAt))
		.limit(PAGE_SIZE + 1);

	const hasMore = entries.length > PAGE_SIZE;
	const items = hasMore ? entries.slice(0, PAGE_SIZE) : entries;

	const entriesWithContent = items.map((entry) => ({
		...entry,
		renderedContent: entry.content ? (marked.parse(entry.content) as string) : null
	}));

	return {
		entries: entriesWithContent,
		hasMore,
		nextCursor: hasMore ? items[items.length - 1].id : null,
		isLoggedIn: !!locals.participant
	};
};
