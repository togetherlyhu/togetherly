import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasLetters, participants } from '$lib/server/db/schema';
import { awardChristmasAchievement } from '$lib/server/services/christmasAchievements';
import { and, eq, or } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const participantId = locals.participant.id;
	const rows = await db
		.select()
		.from(christmasLetters)
		.where(
			and(
				eq(christmasLetters.coupleId, locals.couple.id),
				or(
					eq(christmasLetters.senderId, locals.participant.id),
					eq(christmasLetters.recipientId, locals.participant.id)
				)
			)
		);
	return json({
		letters: rows.map((letter) => {
			const recipient = letter.recipientId === participantId;
			const available = recipient && (!letter.scheduledAt || letter.scheduledAt <= new Date());
			return {
				id: letter.id,
				title: letter.title,
				direction: recipient ? 'received' : 'sent',
				scheduledAt: letter.scheduledAt,
				available,
				body: available ? letter.body : null
			};
		})
	});
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const recipientId = String(body.recipientId ?? '');
	const [recipient] = await db
		.select({ id: participants.id })
		.from(participants)
		.where(and(eq(participants.id, recipientId), eq(participants.coupleId, locals.couple.id)))
		.limit(1);
	if (!recipient || recipient.id === locals.participant.id)
		return json({ error: 'Érvénytelen címzett.' }, { status: 400 });
	const title = String(body.title ?? 'Szerelmes levél')
		.trim()
		.slice(0, 160);
	const text = String(body.body ?? '')
		.trim()
		.slice(0, 5000);
	if (!text) return json({ error: 'A levél szövege kötelező.' }, { status: 400 });
	const scheduledAt = body.scheduledAt ? new Date(String(body.scheduledAt)) : new Date();
	if (Number.isNaN(scheduledAt.getTime()))
		return json({ error: 'Érvénytelen időpont.' }, { status: 400 });
	const [letter] = await db
		.insert(christmasLetters)
		.values({
			coupleId: locals.couple.id,
			senderId: locals.participant.id,
			recipientId,
			title,
			body: text,
			scheduledAt
		})
		.returning();
	await awardChristmasAchievement(locals.couple.id, locals.participant.id, 'letter-sender');
	return json({ letter: { id: letter.id, scheduledAt: letter.scheduledAt } }, { status: 201 });
};
