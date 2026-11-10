import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { setToastCookie } from '$lib/server/services/toast';
import { logger } from '$lib/server/services/logging/logger';
import { db } from '$lib/server/db';
import { changelogEntries } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

function slugify(text: string): string {
	return text
		.toLowerCase()
		.trim()
		.replace(/[^\w\s-]/g, '')
		.replace(/[\s_]+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.moderate');
	return {};
};

export const actions = {
	create: async ({ request, locals, cookies }) => {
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

		const VALID_STATUSES = ['draft', 'published'];
		if (!VALID_STATUSES.includes(status)) {
			return fail(400, { error: 'Érvénytelen státusz.' });
		}

		let slug = slugify(title);
		const [existing] = await db
			.select({ id: changelogEntries.id })
			.from(changelogEntries)
			.where(eq(changelogEntries.slug, slug))
			.limit(1);

		if (existing) {
			slug = `${slug}-${Date.now().toString(36)}`;
		}

		const publishedAt = status === 'published' ? new Date() : null;

		const [entry] = await db
			.insert(changelogEntries)
			.values({
				version,
				slug,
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
				createdBy: locals.participant!.id,
				createdAt: new Date(),
				updatedAt: new Date()
			})
			.returning({ id: changelogEntries.id });

		logger.audit({
			category: 'Admin',
			event: 'Changelog entry created',
			userId: locals.participant!.id,
			metadata: { entryId: entry.id, version, title, status }
		});

		setToastCookie(cookies, status === 'published' ? 'changelog_published' : 'changelog_created');
		throw redirect(302, `/admin/changelog/${entry.id}`);
	}
} satisfies Actions;
