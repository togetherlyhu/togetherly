import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { desc, eq, and, sql, count } from 'drizzle-orm';
import { marked } from 'marked';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
		const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') ?? '20', 10)));
		const category = url.searchParams.get('category') ?? undefined;
		const search = url.searchParams.get('search') ?? undefined;
		const version = url.searchParams.get('version') ?? undefined;
		const offset = (page - 1) * limit;

		const conditions = [eq(changelogEntries.status, 'published')];
		if (category) conditions.push(eq(changelogEntries.category, category));
		if (version) conditions.push(eq(changelogEntries.version, version));
		if (search) {
			conditions.push(
				sql`(${changelogEntries.title} ILIKE ${'%' + search + '%'} OR ${changelogEntries.version} ILIKE ${'%' + search + '%'})`
			);
		}

		const where = and(...conditions);

		const entries = await db
			.select()
			.from(changelogEntries)
			.where(where)
			.orderBy(desc(changelogEntries.publishedAt))
			.limit(limit)
			.offset(offset);

		const [totalResult] = await db.select({ value: count() }).from(changelogEntries).where(where);

		const total = Number(totalResult?.value ?? 0);

		const entriesWithContent = entries.map((entry) => ({
			...entry,
			renderedContent: entry.content ? (marked.parse(entry.content) as string) : null
		}));

		return json({
			entries: entriesWithContent,
			pagination: {
				page,
				limit,
				total,
				hasMore: offset + limit < total
			}
		});
	} catch {
		return json(
			{
				error: 'Szerver hiba',
				entries: [],
				pagination: { page: 1, limit: 20, total: 0, hasMore: false }
			},
			{ status: 500 }
		);
	}
};
