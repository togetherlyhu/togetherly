import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { dates } from '$lib/server/db/schema';
import { asc, desc, eq } from 'drizzle-orm';

const views = ['upcoming', 'ideas', 'completed', 'all'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.participant || !locals.couple) throw redirect(302, '/auth');

	const requestedView = url.searchParams.get('view');
	const view = views.includes(requestedView as (typeof views)[number])
		? (requestedView as (typeof views)[number])
		: 'upcoming';

	const coupleDates = await db
		.select({
			id: dates.id,
			title: dates.title,
			status: dates.status,
			preferredDate: dates.preferredDate,
			preferredTimeExact: dates.preferredTimeExact,
			preferredTimeSlot: dates.preferredTimeSlot,
			createdAt: dates.createdAt
		})
		.from(dates)
		.where(eq(dates.coupleId, locals.couple.id))
		.orderBy(asc(dates.preferredDate), desc(dates.createdAt));

	return { dates: coupleDates, view };
};
