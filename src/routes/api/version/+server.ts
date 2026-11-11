import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getCurrentVersion } from '$lib/server/services/version';
import { logger } from '$lib/server/services/logging/logger';

export const GET: RequestHandler = async () => {
	const current = getCurrentVersion();
	const checkedAt = new Date().toISOString();

	try {
		const [release] = await db
			.select({
				id: changelogEntries.id,
				version: changelogEntries.version,
				slug: changelogEntries.slug,
				title: changelogEntries.title,
				publishedAt: changelogEntries.publishedAt
			})
			.from(changelogEntries)
			.where(eq(changelogEntries.status, 'published'))
			.orderBy(sql`${changelogEntries.publishedAt} DESC NULLS LAST`)
			.limit(1);

		return json(
			{
				current,
				latest: release
					? {
							version: release.version,
							id: release.id,
							slug: release.slug,
							title: release.title,
							url: `/changelog/${release.id}`,
							publishedAt: release.publishedAt?.toISOString() ?? null
						}
					: null,
				latestStatus: release ? 'available' : 'no_published_release',
				checkedAt
			},
			{ headers: { 'cache-control': 'public, max-age=60' } }
		);
	} catch (error) {
		logger.error({
			category: 'System',
			event: 'Failed to read latest app version from changelog',
			error
		});
		return json(
			{
				current,
				latest: null,
				latestStatus: 'unavailable',
				checkedAt,
				error: 'Failed to read the latest published changelog entry.'
			},
			{
				status: 503,
				headers: { 'cache-control': 'no-store' }
			}
		);
	}
};
