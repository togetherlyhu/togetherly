import { redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { requirePermission, deleteParticipantCascade } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { logger } from '$lib/server/services/logging/logger';
import { participants, couples, sessions } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ locals, params }) => {
	requirePermission(locals, 'users.view');

	const [participant] = await db
		.select()
		.from(participants)
		.where(eq(participants.id, params.participantId))
		.limit(1);

	if (!participant) throw redirect(302, '/admin/participants');

	let coupleName = null;
	if (participant.coupleId) {
		const [couple] = await db
			.select({ displayName: couples.displayName, name: couples.name })
			.from(couples)
			.where(eq(couples.id, participant.coupleId))
			.limit(1);
		coupleName = couple?.displayName || couple?.name || null;
	}

	const participantSessions = await db
		.select()
		.from(sessions)
		.where(eq(sessions.participantId, params.participantId))
		.orderBy(desc(sessions.createdAt));

	return { participant, coupleName, sessions: participantSessions };
};

export const actions = {
	updateName: async ({ request, locals, params }) => {
		requirePermission(locals, 'users.edit');

		const formData = await request.formData();
		const name = formData.get('name')?.toString().trim();
		if (!name) return fail(400, { error: 'A név nem lehet üres.' });

		await db.update(participants).set({ name }).where(eq(participants.id, params.participantId));

		logger.audit({
			category: 'Admin',
			event: 'Participant name updated',
			userId: locals.participant!.id,
			metadata: { participantId: params.participantId, newName: name }
		});

		return { success: true };
	},

	updateEmail: async ({ request, locals, params }) => {
		requirePermission(locals, 'users.edit');

		const formData = await request.formData();
		const email = formData.get('email')?.toString().trim().toLowerCase();
		if (!email || !email.includes('@')) return fail(400, { error: 'Érvénytelen email cím.' });

		const [existing] = await db
			.select({ id: participants.id })
			.from(participants)
			.where(eq(participants.email, email))
			.limit(1);
		if (existing && existing.id !== params.participantId) {
			return fail(400, { error: 'Ez az email cím már használatban van.' });
		}

		await db.update(participants).set({ email }).where(eq(participants.id, params.participantId));

		logger.audit({
			category: 'Admin',
			event: 'Participant email updated',
			userId: locals.participant!.id,
			metadata: { participantId: params.participantId, newEmail: email }
		});

		return { success: true };
	},

	updateRole: async ({ request, locals, params }) => {
		requirePermission(locals, 'users.edit');

		const formData = await request.formData();
		const role = formData.get('role')?.toString().trim();

		if (!role || !['admin', 'member'].includes(role)) {
			return fail(400, { error: 'Érvénytelen szerep.' });
		}

		const [existing] = await db
			.select({ role: participants.role })
			.from(participants)
			.where(eq(participants.id, params.participantId))
			.limit(1);
		const oldRole = existing?.role ?? null;

		await db.update(participants).set({ role }).where(eq(participants.id, params.participantId));

		logger.audit({
			category: 'Admin',
			event: 'Participant role changed',
			userId: locals.participant!.id,
			metadata: { participantId: params.participantId, oldRole, newRole: role }
		});

		return { success: true };
	},

	deleteParticipant: async ({ locals, params }) => {
		requirePermission(locals, 'users.suspend');

		await deleteParticipantCascade(params.participantId);

		logger.audit({
			category: 'Admin',
			event: 'Participant deleted',
			userId: locals.participant!.id,
			metadata: { participantId: params.participantId }
		});

		throw redirect(302, '/admin/participants');
	}
} satisfies Actions;
