import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { marked } from 'marked';

function escapeXml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export const GET: RequestHandler = async () => {
	const entries = await db
		.select()
		.from(changelogEntries)
		.where(eq(changelogEntries.status, 'published'))
		.orderBy(desc(changelogEntries.publishedAt))
		.limit(20);

	const items = entries
		.map((entry) => {
			const description = entry.shortDescription || '';
			const contentHtml = entry.content ? (marked.parse(entry.content) as string) : '';
			const pubDate = entry.publishedAt
				? new Date(entry.publishedAt).toUTCString()
				: new Date(entry.createdAt).toUTCString();

			return `    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>https://togetherly.app/changelog/${escapeXml(entry.slug)}</link>
      <guid>https://togetherly.app/changelog/${escapeXml(entry.slug)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(entry.category)}</category>
      <description>${escapeXml(description)}</description>
      <content:encoded><![CDATA[${contentHtml}]]></content:encoded>
    </item>`;
		})
		.join('\n');

	const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Togetherly — Változásnapló</title>
    <link>https://togetherly.app/changelog</link>
    <description>A Togetherly legújabb frissítései és fejlesztései</description>
    <language>hu-HU</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://togetherly.app/changelog/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

	return new Response(rss, {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
