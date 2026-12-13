import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasWishlistItems } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';

export const POST: RequestHandler = async ({ locals, params }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });

	const itemId = params.itemId;
	if (!/^[0-9a-f-]{36}$/i.test(itemId))
		return json({ error: 'A kívánság nem található.' }, { status: 404 });

	const [item] = await db
		.select()
		.from(christmasWishlistItems)
		.where(
			and(
				eq(christmasWishlistItems.id, itemId),
				eq(christmasWishlistItems.coupleId, locals.couple.id),
				eq(christmasWishlistItems.visibility, 'shared')
			)
		)
		.limit(1);
	if (!item) return json({ error: 'A kívánság nem található.' }, { status: 404 });
	if (item.ownerId === locals.participant.id)
		return json({ error: 'A saját kívánságodat nem jelölheted megvásároltnak.' }, { status: 400 });
	if (item.reservedById && item.reservedById !== locals.participant.id)
		return json({ error: 'Ezt a kívánságot már lefoglalta a párod.' }, { status: 409 });

	await db
		.update(christmasWishlistItems)
		.set({
			purchased: true,
			reservedById: item.reservedById ?? locals.participant.id,
			reservedAt: item.reservedAt ?? new Date()
		})
		.where(eq(christmasWishlistItems.id, item.id));

	return json({ purchased: true });
};
