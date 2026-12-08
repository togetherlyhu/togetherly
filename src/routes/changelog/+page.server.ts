import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { count, desc, eq } from 'drizzle-orm';
import { marked } from 'marked';

const PAGE_SIZE = 10;

export const load: PageServerLoad = async ({ url, locals }) => {
	const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

	const where = eq(changelogEntries.status, 'published');

	const [countRow] = await db.select({ value: count() }).from(changelogEntries).where(where);
	const total = countRow?.value ?? 0;
	const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const currentPage = Math.min(page, pageCount);

	const entries = await db
		.select()
		.from(changelogEntries)
		.where(where)
		.orderBy(desc(changelogEntries.publishedAt), desc(changelogEntries.id))
		.limit(PAGE_SIZE)
		.offset((currentPage - 1) * PAGE_SIZE);

	const entriesWithContent = entries.map((entry) => ({
		...entry,
		renderedContent: entry.content ? (marked.parse(entry.content) as string) : null
	}));

	return {
		entries: entriesWithContent,
		page: currentPage,
		pageCount,
		total,
		pageSize: PAGE_SIZE,
		isLoggedIn: !!locals.participant
	};
};
