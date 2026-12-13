import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasGifts, participants } from '$lib/server/db/schema';
import { and, eq, or } from 'drizzle-orm';
import { hasPlusAccess } from '$lib/server/services/entitlements';
import { awardChristmasAchievement } from '$lib/server/services/christmasAchievements';
import { sendChristmasGiftNotification } from '$lib/server/services/email';
import { logger } from '$lib/server/services/logging/logger';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const participantId = locals.participant.id;
	const rows = await db
		.select()
		.from(christmasGifts)
		.where(
			and(
				eq(christmasGifts.coupleId, locals.couple.id),
				or(
					eq(christmasGifts.senderId, locals.participant.id),
					eq(christmasGifts.recipientId, locals.participant.id)
				)
			)
		);
	return json({
		plusAccess: await hasPlusAccess(locals.couple.id),
		gifts: rows.map((gift) => ({
			id: gift.id,
			giftType: gift.giftType,
			plusDesign: gift.plusDesign,
			opened: Boolean(gift.openedAt),
			direction: gift.recipientId === participantId ? 'received' : 'sent',
			createdAt: gift.createdAt,
			message: gift.recipientId === participantId && gift.openedAt ? gift.message : null
		}))
	});
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const giftType = String(body.giftType ?? '').trim();
	const allowed = ['love-note', 'flowers', 'chocolate', 'teddy', 'voucher', 'custom'];
	if (!allowed.includes(giftType))
		return json({ error: 'Érvénytelen ajándéktípus.' }, { status: 400 });
	const recipientId = String(body.recipientId ?? '').trim();
	if (!recipientId) return json({ error: 'Hiányzó címzett.' }, { status: 400 });
	const [recipient] = await db
		.select({ id: participants.id, name: participants.name, email: participants.email })
		.from(participants)
		.where(and(eq(participants.id, recipientId), eq(participants.coupleId, locals.couple.id)))
		.limit(1);
	if (!recipient || recipient.id === locals.participant.id) {
		return json({ error: 'Érvénytelen pártag címzett.' }, { status: 400 });
	}
	const message =
		String(body.message ?? '')
			.trim()
			.slice(0, 1200) || null;
	if (giftType === 'love-note' && !message) {
		return json({ error: 'Szerelmes üzenethez írj egy személyes üzenetet.' }, { status: 400 });
	}
	const plusDesign = Boolean(body.plusDesign) && (await hasPlusAccess(locals.couple.id));
	const [gift] = await db
		.insert(christmasGifts)
		.values({
			coupleId: locals.couple.id,
			senderId: locals.participant.id,
			recipientId,
			giftType,
			message,
			plusDesign
		})
		.returning();
	await awardChristmasAchievement(locals.couple.id, locals.participant.id, 'gift-giver');
	let emailNotificationSent = true;
	try {
		await sendChristmasGiftNotification(
			{ name: recipient.name, email: recipient.email },
			locals.participant.name || 'A párod'
		);
	} catch (error) {
		emailNotificationSent = false;
		logger.error({
			category: 'Email',
			event: 'Christmas gift notification delivery failed',
			error,
			metadata: {
				giftId: gift.id,
				recipientId: recipient.id,
				senderId: locals.participant.id
			}
		});
	}
	return json(
		{
			gift: { id: gift.id, giftType: gift.giftType, opened: false },
			emailNotificationSent
		},
		{ status: 201 }
	);
};
