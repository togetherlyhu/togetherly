import type { PageServerLoad } from './$types';
import { requirePermission } from '$lib/server/services/admin';
import { db } from '$lib/server/db';
import { participants, adminRoles, participantAdminRoles } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { logger } from '$lib/server/services/logging/logger';

export const load: PageServerLoad = async ({ locals }) => {
	requirePermission(locals, 'admins.manage');

	const admins = await db
		.select({
			id: participants.id,
			name: participants.name,
			email: participants.email,
			role: participants.role
		})
		.from(participants)
		.where(eq(participants.role, 'admin'));

	const roles = await db.select().from(adminRoles).orderBy(adminRoles.name);

	const adminsWithRoles = await Promise.all(
		admins.map(async (admin) => {
			const assigned = await db
				.select({ roleName: adminRoles.name })
				.from(participantAdminRoles)
				.innerJoin(adminRoles, eq(participantAdminRoles.roleId, adminRoles.id))
				.where(eq(participantAdminRoles.participantId, admin.id));
			return { ...admin, roles: assigned.map((r) => r.roleName) };
		})
	);

	return { admins: adminsWithRoles, roles };
};

export const actions = {
	assignRole: async ({ request, locals }) => {
		requirePermission(locals, 'admins.manage');

		const formData = await request.formData();
		const participantId = formData.get('participantId')?.toString();
		const roleName = formData.get('roleName')?.toString();

		if (!participantId || !roleName) return fail(400, { error: 'Hiányzó adatok.' });

		const [role] = await db
			.select({ id: adminRoles.id })
			.from(adminRoles)
			.where(eq(adminRoles.name, roleName))
			.limit(1);

		if (!role) return fail(400, { error: 'Ismeretlen szerep.' });

		await db
			.delete(participantAdminRoles)
			.where(eq(participantAdminRoles.participantId, participantId));
		await db.insert(participantAdminRoles).values({ participantId, roleId: role.id });

		logger.audit({
			category: 'Admin',
			event: 'Admin role assigned',
			userId: locals.participant!.id,
			metadata: { participantId, roleName }
		});

		return { success: true };
	}
};
