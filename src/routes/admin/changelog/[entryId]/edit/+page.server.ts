import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'content.moderate');

	const [entry] = await db
		.select()
		.from(changelogEntries)
		.where(eq(changelogEntries.id, params.entryId))
		.limit(1);

	if (!entry) throw redirect(302, '/admin/changelog');

	return {
		entry: {
			id: entry.id,
			version: entry.version,
			slug: entry.slug,
			title: entry.title,
			shortDescription: entry.shortDescription ?? '',
			content: entry.content ?? '',
			category: entry.category,
			icon: entry.icon ?? '',
			status: entry.status,
			featured: entry.featured,
			notifyUsers: entry.notifyUsers,
			showPopup: entry.showPopup,
			publishedAt: entry.publishedAt
		}
	};
};

export const actions = {
	update: async ({ request, params, locals, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const formData = await request.formData();
		const version = formData.get('version')?.toString().trim();
		const title = formData.get('title')?.toString().trim();
		const shortDescription = formData.get('shortDescription')?.toString().trim() || null;
		const content = formData.get('content')?.toString().trim() || null;
		const category = formData.get('category')?.toString() || 'feature';
		const icon = formData.get('icon')?.toString().trim() || null;
		const status = formData.get('status')?.toString() || 'draft';
		const featured = formData.get('featured') === 'on';
		const notifyUsers = formData.get('notifyUsers') === 'on';
		const showPopup = formData.get('showPopup') === 'on';

		if (!version || !title) {
			return fail(400, { error: 'A verzió és a cím kötelező.' });
		}

		const VALID_CATEGORIES = [
			'feature',
			'improvement',
			'fix',
			'security',
			'performance',
			'ui',
			'mobile',
			'infrastructure'
		];
		if (!VALID_CATEGORIES.includes(category)) {
			return fail(400, { error: 'Érvénytelen kategória.' });
		}

		const [existing] = await db
			.select({ status: changelogEntries.status, publishedAt: changelogEntries.publishedAt })
			.from(changelogEntries)
			.where(eq(changelogEntries.id, params.entryId))
			.limit(1);

		if (!existing) return fail(404, { error: 'Bejegyzés nem található.' });

		const publishedAt =
			status === 'published' && existing.status !== 'published' ? new Date() : existing.publishedAt;

		await db
			.update(changelogEntries)
			.set({
				version,
				title,
				shortDescription,
				content,
				category,
				icon,
				status,
				featured,
				notifyUsers,
				showPopup,
				publishedAt,
				updatedAt: new Date()
			})
			.where(eq(changelogEntries.id, params.entryId));

		logger.audit({
			category: 'Admin',
			event: 'Changelog entry updated',
			userId: locals.participant!.id,
			metadata: { entryId: params.entryId, version, title }
		});

		setToastCookie(cookies, 'changelog_updated');
		throw redirect(302, `/admin/changelog/${params.entryId}`);
	}
} satisfies Actions;
