import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasAchievements, christmasParticipantAchievements } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const achievements = await db
		.select({
			id: christmasAchievements.id,
			key: christmasAchievements.key,
			title: christmasAchievements.title,
			description: christmasAchievements.description,
			icon: christmasAchievements.icon,
			secret: christmasAchievements.secret,
			progress: christmasParticipantAchievements.progress,
			unlockedAt: christmasParticipantAchievements.unlockedAt
		})
		.from(christmasAchievements)
		.leftJoin(
			christmasParticipantAchievements,
			and(
				eq(christmasParticipantAchievements.achievementId, christmasAchievements.id),
				eq(christmasParticipantAchievements.participantId, locals.participant.id)
			)
		);
	return json({ achievements });
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const key = String(body.key ?? '').trim();
	if (!key) return json({ error: 'Hiányzó jelvény.' }, { status: 400 });
	const [achievement] = await db
		.select()
		.from(christmasAchievements)
		.where(eq(christmasAchievements.key, key))
		.limit(1);
	if (!achievement) return json({ error: 'A jelvény nem található.' }, { status: 404 });
	await db
		.insert(christmasParticipantAchievements)
		.values({
			coupleId: locals.couple.id,
			participantId: locals.participant.id,
			achievementId: achievement.id,
			progress: 1,
			unlockedAt: new Date()
		})
		.onConflictDoUpdate({
			target: [
				christmasParticipantAchievements.participantId,
				christmasParticipantAchievements.achievementId
			],
			set: { progress: 1, unlockedAt: new Date() }
		});
	return json({ achievement: achievement.key });
};
