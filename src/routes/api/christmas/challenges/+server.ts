import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import {
	christmasChallengeLibrary,
	christmasChallenges,
	participants
} from '$lib/server/db/schema';
import { awardChristmasAchievement } from '$lib/server/services/christmasAchievements';
import { and, asc, desc, eq, lt } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Budapest' }).format(
		new Date()
	);
	let [challenge] = await db
		.select()
		.from(christmasChallenges)
		.where(
			and(
				eq(christmasChallenges.coupleId, locals.couple.id),
				eq(christmasChallenges.dateKey, dateKey)
			)
		)
		.limit(1);
	if (!challenge) {
		const library = await db
			.select()
			.from(christmasChallengeLibrary)
			.where(eq(christmasChallengeLibrary.active, true))
			.orderBy(asc(christmasChallengeLibrary.createdAt));
		if (library.length === 0) {
			return json({ error: 'Jelenleg nincs aktív napi kihívás.' }, { status: 503 });
		}

		const usedChallenges = await db
			.select({ libraryId: christmasChallenges.libraryId })
			.from(christmasChallenges)
			.where(eq(christmasChallenges.coupleId, locals.couple.id));
		const usedIds = new Set(usedChallenges.map((entry) => entry.libraryId).filter(Boolean));
		const unusedLibrary = library.filter((entry) => !usedIds.has(entry.id));
		const available = unusedLibrary.length > 0 ? unusedLibrary : library;
		const seed = [...`${dateKey}:${locals.couple.id}`].reduce(
			(hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0,
			0
		);
		const selected = available[seed % available.length];
		const [created] = await db
			.insert(christmasChallenges)
			.values({
				coupleId: locals.couple.id,
				libraryId: selected.id,
				dateKey,
				category: selected.category,
				title: selected.title,
				description: selected.description
			})
			.onConflictDoNothing()
			.returning();
		if (created) {
			challenge = created;
		} else {
			[challenge] = await db
				.select()
				.from(christmasChallenges)
				.where(
					and(
						eq(christmasChallenges.coupleId, locals.couple.id),
						eq(christmasChallenges.dateKey, dateKey)
					)
				)
				.limit(1);
		}
	}
	if (!challenge) {
		return json({ error: 'A mai kihívás létrehozása nem sikerült.' }, { status: 500 });
	}

	const history = await db
		.select({
			id: christmasChallenges.id,
			dateKey: christmasChallenges.dateKey,
			category: christmasChallenges.category,
			title: christmasChallenges.title,
			description: christmasChallenges.description,
			completedByA: christmasChallenges.completedByA,
			completedByB: christmasChallenges.completedByB,
			completedAt: christmasChallenges.completedAt
		})
		.from(christmasChallenges)
		.where(
			and(
				eq(christmasChallenges.coupleId, locals.couple.id),
				lt(christmasChallenges.dateKey, dateKey)
			)
		)
		.orderBy(desc(christmasChallenges.dateKey));

	return json({ challenge, history });
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const dateKey = String(body.dateKey ?? '').trim();
	if (!dateKey) return json({ error: 'Hiányzó dátum.' }, { status: 400 });
	const partnerRows = await db
		.select({ id: participants.id })
		.from(participants)
		.where(eq(participants.coupleId, locals.couple.id))
		.orderBy(asc(participants.id));
	if (partnerRows.length !== 2)
		return json({ error: 'Nincs teljes párkapcsolat.' }, { status: 400 });
	const slotA = partnerRows[0].id === locals.participant.id;
	const [challenge] = await db
		.select()
		.from(christmasChallenges)
		.where(
			and(
				eq(christmasChallenges.coupleId, locals.couple.id),
				eq(christmasChallenges.dateKey, dateKey)
			)
		)
		.limit(1);
	if (!challenge) return json({ error: 'A kihívás nem található.' }, { status: 404 });
	const set = slotA ? { completedByA: true } : { completedByB: true };
	const [updated] = await db
		.update(christmasChallenges)
		.set(set)
		.where(eq(christmasChallenges.id, challenge.id))
		.returning();
	const complete = updated.completedByA && updated.completedByB;
	if (complete) {
		await awardChristmasAchievement(locals.couple.id, locals.participant.id, 'challenge-complete');
	}
	if (complete && !updated.completedAt) {
		const [finished] = await db
			.update(christmasChallenges)
			.set({ completedAt: new Date() })
			.where(eq(christmasChallenges.id, challenge.id))
			.returning();
		return json({ challenge: finished });
	}
	return json({ challenge: updated });
};
