import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasTrees } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const year = new Date().getFullYear();
	const [tree] = await db
		.select()
		.from(christmasTrees)
		.where(and(eq(christmasTrees.coupleId, locals.couple.id), eq(christmasTrees.year, year)))
		.limit(1);
	return json({
		year,
		state: tree?.state ?? { lights: 'gold', garland: true, topper: 'star', ornaments: [] }
	});
};

export const PUT: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
		return json({ error: 'Érvénytelen faállapot.' }, { status: 400 });
	}
	const currentYear = new Date().getFullYear();
	const year = typeof body.year === 'number' ? body.year : currentYear;
	if (year < 2020 || year > 2100) return json({ error: 'Érvénytelen év.' }, { status: 400 });
	if (year !== currentYear) {
		return json({ error: 'A korábbi évek archívumai nem módosíthatók.' }, { status: 400 });
	}
	await db
		.insert(christmasTrees)
		.values({
			coupleId: locals.couple.id,
			year,
			state: body.state,
			updatedBy: locals.participant.id
		})
		.onConflictDoUpdate({
			target: [christmasTrees.coupleId, christmasTrees.year],
			set: { state: body.state, updatedBy: locals.participant.id, updatedAt: new Date() }
		});
	return json({ year, state: body.state });
};
