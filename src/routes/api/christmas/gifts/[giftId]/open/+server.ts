import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasGifts } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';

export const POST: RequestHandler = async ({ locals, params }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });

	const giftId = params.giftId;
	if (!/^[0-9a-f-]{36}$/i.test(giftId))
		return json({ error: 'Az ajándék nem található.' }, { status: 404 });

	const [gift] = await db
		.select()
		.from(christmasGifts)
		.where(
			and(
				eq(christmasGifts.id, giftId),
				eq(christmasGifts.coupleId, locals.couple.id),
				eq(christmasGifts.recipientId, locals.participant.id)
			)
		)
		.limit(1);
	if (!gift) return json({ error: 'Az ajándék nem található.' }, { status: 404 });

	const openedAt = gift.openedAt ?? new Date();
	if (!gift.openedAt) {
		await db.update(christmasGifts).set({ openedAt }).where(eq(christmasGifts.id, gift.id));
	}

	return json({ giftType: gift.giftType, message: gift.message, openedAt });
};
