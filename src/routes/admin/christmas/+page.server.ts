import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { christmasChallengeLibrary, christmasContent } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'content.view');
	const content = await db
		.select()
		.from(christmasContent)
		.orderBy(desc(christmasContent.updatedAt));
	const challenges = await db
		.select()
		.from(christmasChallengeLibrary)
		.orderBy(desc(christmasChallengeLibrary.updatedAt));
	return { content, challenges };
};

export const actions: Actions = {
	save: async ({ locals, request }) => {
		requirePermission(locals, 'content.moderate');
		if (!locals.participant) throw redirect(302, '/auth');
		const form = await request.formData();
		const id = form.get('id')?.toString();
		const type = form.get('type')?.toString().trim();
		const title = form.get('title')?.toString().trim() || null;
		const body = form.get('body')?.toString().trim();
		const status = form.get('status')?.toString() === 'published' ? 'published' : 'draft';
		if (!type || !body) return fail(400, { error: 'A típus és a tartalom kötelező.' });
		if (id) {
			await db
				.update(christmasContent)
				.set({ type, title, body, status, updatedAt: new Date() })
				.where(eq(christmasContent.id, id));
		} else {
			await db
				.insert(christmasContent)
				.values({ type, title, body, status, locale: 'hu-HU', createdBy: locals.participant.id });
		}
		return { success: true };
	},
	saveChallenge: async ({ locals, request }) => {
		requirePermission(locals, 'content.moderate');
		const form = await request.formData();
		const id = form.get('id')?.toString();
		const category = form.get('category')?.toString().trim();
		const title = form.get('title')?.toString().trim();
		const description = form.get('description')?.toString().trim();
		const active = form.get('active')?.toString() === 'active';
		if (
			!category ||
			!title ||
			!description ||
			category.length > 80 ||
			title.length > 160 ||
			description.length > 5000
		) {
			return fail(400, {
				error: 'A kategória, cím és leírás kötelező; ellenőrizd a mezők hosszát.'
			});
		}
		if (id) {
			await db
				.update(christmasChallengeLibrary)
				.set({ category, title, description, active, updatedAt: new Date() })
				.where(eq(christmasChallengeLibrary.id, id));
		} else {
			await db.insert(christmasChallengeLibrary).values({ category, title, description, active });
		}
		return { success: true };
	}
};
