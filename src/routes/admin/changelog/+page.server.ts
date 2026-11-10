import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { changelogEntries, participants } from '$lib/server/db/schema';
import { desc, eq, and, sql, count } from 'drizzle-orm';

const PAGE_SIZE = 20;

export const load: PageServerLoad = async ({ locals, url }) => {
	requirePermission(locals, 'content.view');

	const search = url.searchParams.get('search') ?? undefined;
	const category = url.searchParams.get('category') ?? undefined;
	const status = url.searchParams.get('status') ?? undefined;
	const _cursor = url.searchParams.get('cursor') ?? undefined;

	const conditions = [];
	if (search) {
		conditions.push(
			sql`(${changelogEntries.title} ILIKE ${'%' + search + '%'} OR ${changelogEntries.version} ILIKE ${'%' + search + '%'})`
		);
	}
	if (category) {
		conditions.push(eq(changelogEntries.category, category));
	}
	if (status) {
		conditions.push(eq(changelogEntries.status, status));
	}

	const baseWhere = conditions.length > 0 ? and(...conditions) : sql`true`;

	const entries = await db
		.select({
			id: changelogEntries.id,
			version: changelogEntries.version,
			slug: changelogEntries.slug,
			title: changelogEntries.title,
			shortDescription: changelogEntries.shortDescription,
			category: changelogEntries.category,
			icon: changelogEntries.icon,
			status: changelogEntries.status,
			featured: changelogEntries.featured,
			publishedAt: changelogEntries.publishedAt,
			createdBy: changelogEntries.createdBy,
			createdAt: changelogEntries.createdAt
		})
		.from(changelogEntries)
		.where(baseWhere)
		.orderBy(desc(changelogEntries.publishedAt), desc(changelogEntries.createdAt))
		.limit(PAGE_SIZE + 1);

	const hasMore = entries.length > PAGE_SIZE;
	const items = hasMore ? entries.slice(0, PAGE_SIZE) : entries;

	const enriched = await Promise.all(
		items.map(async (e) => {
			if (!e.createdBy) return { ...e, creatorName: null };
			const [creator] = await db
				.select({ name: participants.name })
				.from(participants)
				.where(eq(participants.id, e.createdBy))
				.limit(1);
			return { ...e, creatorName: creator?.name ?? null };
		})
	);

	const [totalResult] = await db.select({ value: count() }).from(changelogEntries);

	return {
		entries: enriched,
		hasMore,
		nextCursor: hasMore ? items[items.length - 1].id : null,
		totalCount: Number(totalResult?.value ?? 0),
		filters: { search, category, status }
	};
};

export const actions = {
	bulkDelete: async ({ request, locals, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const formData = await request.formData();
		const ids = formData.get('ids')?.toString();
		if (!ids) return fail(400, { error: 'Hiányzó azonosítók.' });

		const idList = ids.split(',').filter(Boolean);
		if (idList.length === 0) return fail(400, { error: 'Nincsenek kiválasztott bejegyzések.' });

		for (const id of idList) {
			await db.delete(changelogEntries).where(eq(changelogEntries.id, id));
		}

		logger.audit({
			category: 'Admin',
			event: 'Changelog entries bulk deleted',
			userId: locals.participant!.id,
			metadata: { count: idList.length }
		});

		setToastCookie(cookies, 'changelog_deleted');
		return { success: true };
	},

	bulkPublish: async ({ request, locals, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const formData = await request.formData();
		const ids = formData.get('ids')?.toString();
		if (!ids) return fail(400, { error: 'Hiányzó azonosítók.' });

		const idList = ids.split(',').filter(Boolean);
		if (idList.length === 0) return fail(400, { error: 'Nincsenek kiválasztott bejegyzések.' });

		for (const id of idList) {
			await db
				.update(changelogEntries)
				.set({ status: 'published', publishedAt: new Date(), updatedAt: new Date() })
				.where(eq(changelogEntries.id, id));
		}

		logger.audit({
			category: 'Admin',
			event: 'Changelog entries bulk published',
			userId: locals.participant!.id,
			metadata: { count: idList.length }
		});

		setToastCookie(cookies, 'changelog_published');
		return { success: true };
	}
} satisfies Actions;
