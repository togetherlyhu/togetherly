import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { marked } from 'marked';

export const load: PageServerLoad = async ({ params }) => {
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
		throw error(404, 'Bejegyzés nem található');
	}

	const renderedContent = entry.content ? (marked.parse(entry.content) as string) : '';

	return {
		entry,
		renderedContent,
		seo: {
			title: `${entry.title} — Változásnapló — Togetherly`,
			description: entry.shortDescription || `Változásnapló bejegyzés: ${entry.title}`,
			url: `/changelog/${entry.slug}`,
			publishedTime: entry.publishedAt?.toISOString(),
			modifiedTime: entry.updatedAt?.toISOString()
		}
	};
};
