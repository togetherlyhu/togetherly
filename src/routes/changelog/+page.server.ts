import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { desc, eq, and, sql } from 'drizzle-orm';
import { marked } from 'marked';

const PAGE_SIZE = 10;

export const load: PageServerLoad = async ({ url }) => {
	const category = url.searchParams.get('category') ?? undefined;
	const cursor = url.searchParams.get('cursor') ?? undefined;

	const conditions = [eq(changelogEntries.status, 'published')];
	if (category) {
		conditions.push(eq(changelogEntries.category, category));
	}

	const baseWhere = and(...conditions);

	const entries = await db
		.select()
		.from(changelogEntries)
		.where(baseWhere)
		.orderBy(desc(changelogEntries.publishedAt))
		.limit(PAGE_SIZE + 1);

	const hasMore = entries.length > PAGE_SIZE;
	const items = hasMore ? entries.slice(0, PAGE_SIZE) : entries;

	const entriesWithContent = items.map((entry) => ({
		...entry,
		renderedContent: entry.content ? (marked.parse(entry.content) as string) : null
	}));

	const CATEGORIES = [
		{ value: 'feature', label: 'Jellemző', icon: '✨' },
		{ value: 'improvement', label: 'Fejlesztés', icon: '🚀' },
		{ value: 'fix', label: 'Javítás', icon: '🐛' },
		{ value: 'security', label: 'Biztonság', icon: '🔒' },
		{ value: 'performance', label: 'Teljesítmény', icon: '⚡' },
		{ value: 'ui', label: 'Felület', icon: '🎨' },
		{ value: 'mobile', label: 'Mobil', icon: '📱' },
		{ value: 'infrastructure', label: 'Infrastruktúra', icon: '🏗️' }
	];

	return {
		entries: entriesWithContent,
		hasMore,
		nextCursor: hasMore ? items[items.length - 1].id : null,
		categories: CATEGORIES,
		currentCategory: category ?? null
	};
};
