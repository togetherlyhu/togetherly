import { redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission, deleteCoupleCascade } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { logger } from '$lib/server/services/logging/logger';
import { couples, participants, dates } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'couples.view');

	const [couple] = await db.select().from(couples).where(eq(couples.id, params.coupleId)).limit(1);
	if (!couple) throw redirect(302, '/admin/couples');

	const coupleParticipants = await db
		.select()
		.from(participants)
		.where(eq(participants.coupleId, params.coupleId));

	const coupleDates = await db
		.select()
		.from(dates)
		.where(eq(dates.coupleId, params.coupleId))
		.orderBy(desc(dates.createdAt));

	return { couple, participants: coupleParticipants, dates: coupleDates };
};

export const actions = {
	updateName: async ({ request, locals, params }) => {
		requirePermission(locals, 'couples.manage');

		const formData = await request.formData();
		const displayName = formData.get('displayName')?.toString().trim() || null;

		await db
			.update(couples)
			.set({ displayName, updatedAt: new Date() })
			.where(eq(couples.id, params.coupleId));

		logger.audit({
			category: 'Admin',
			event: 'Couple name updated',
			userId: locals.participant!.id,
			metadata: { coupleId: params.coupleId }
		});

		return { success: true };
	},

	deleteCouple: async ({ locals, params }) => {
		requirePermission(locals, 'couples.manage');

		await deleteCoupleCascade(params.coupleId);

		logger.audit({
			category: 'Admin',
			event: 'Couple deleted',
			userId: locals.participant!.id,
			metadata: { coupleId: params.coupleId }
		});

		throw redirect(302, '/admin/couples');
	}
} satisfies Actions;
