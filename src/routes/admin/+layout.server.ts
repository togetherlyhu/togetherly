import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { adminNotifications } from '$lib/server/db/schema';
import { eq, count } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.isAdmin) throw redirect(302, '/');

	let unreadCount = 0;
	try {
		const [result] = await db
			.select({ value: count() })
			.from(adminNotifications)
			.where(eq(adminNotifications.read, 'false'));
		unreadCount = Number(result?.value ?? 0);
	} catch {
		// Notifications table may not exist yet
	}

	return { unreadCount };
};
