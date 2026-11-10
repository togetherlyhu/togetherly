import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { changelogEntries, participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { marked } from 'marked';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'content.view');

	const [entry] = await db
		.select()
		.from(changelogEntries)
		.where(eq(changelogEntries.id, params.entryId))
		.limit(1);

	if (!entry) throw redirect(302, '/admin/changelog');

	let creatorName = null;
	if (entry.createdBy) {
		const [creator] = await db
			.select({ name: participants.name })
			.from(participants)
			.where(eq(participants.id, entry.createdBy))
			.limit(1);
		creatorName = creator?.name ?? null;
	}

	const renderedContent = entry.content ? (marked.parse(entry.content) as string) : null;

	return {
		entry,
		creatorName,
		renderedContent
	};
};

export const actions = {
	deleteEntry: async ({ locals, params, cookies }) => {
		requirePermission(locals, 'content.moderate');

		await db.delete(changelogEntries).where(eq(changelogEntries.id, params.entryId));

		logger.audit({
			category: 'Admin',
			event: 'Changelog entry deleted',
			userId: locals.participant!.id,
			metadata: { entryId: params.entryId }
		});

		setToastCookie(cookies, 'changelog_deleted');
		throw redirect(302, '/admin/changelog');
	},

	togglePublish: async ({ locals, params, cookies }) => {
		requirePermission(locals, 'content.moderate');

		const [entry] = await db
			.select({ status: changelogEntries.status })
			.from(changelogEntries)
			.where(eq(changelogEntries.id, params.entryId))
			.limit(1);

		if (!entry) return fail(404, { error: 'Bejegyzés nem található.' });

		const newStatus = entry.status === 'published' ? 'draft' : 'published';
		const publishedAt = newStatus === 'published' ? new Date() : null;

		await db
			.update(changelogEntries)
			.set({
				status: newStatus,
				publishedAt,
				updatedAt: new Date()
			})
			.where(eq(changelogEntries.id, params.entryId));

		logger.audit({
			category: 'Admin',
			event: `Changelog entry ${newStatus === 'published' ? 'published' : 'unpublished'}`,
			userId: locals.participant!.id,
			metadata: { entryId: params.entryId }
		});

		setToastCookie(
			cookies,
			newStatus === 'published' ? 'changelog_published' : 'changelog_updated'
		);
		return { success: true };
	}
} satisfies Actions;
