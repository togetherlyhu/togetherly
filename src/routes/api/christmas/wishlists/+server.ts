import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { christmasWishlistItems } from '$lib/server/db/schema';
import { and, eq, or } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const participantId = locals.participant.id;
	const rows = await db
		.select()
		.from(christmasWishlistItems)
		.where(
			and(
				eq(christmasWishlistItems.coupleId, locals.couple.id),
				or(
					eq(christmasWishlistItems.visibility, 'shared'),
					eq(christmasWishlistItems.ownerId, locals.participant.id)
				)
			)
		);
	return json({
		items: rows.map((item) => ({
			id: item.id,
			ownerId: item.ownerId,
			title: item.title,
			note: item.ownerId === participantId ? item.note : null,
			productUrl: item.productUrl,
			imageUrl: item.imageUrl,
			priority: item.priority,
			visibility: item.visibility,
			reserved: item.ownerId !== participantId ? Boolean(item.reservedById) : undefined,
			reservedByMe:
				item.ownerId !== participantId ? item.reservedById === participantId : undefined,
			purchasedByMe:
				item.ownerId !== participantId
					? Boolean(item.purchased && item.reservedById === participantId)
					: undefined,
			purchased: item.ownerId === participantId ? item.purchased : undefined
		}))
	});
};

export const POST: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = await request.json();
	const title = String(body.title ?? '')
		.trim()
		.slice(0, 160);
	if (!title) return json({ error: 'A kívánság címe kötelező.' }, { status: 400 });
	const visibility = body.visibility === 'private' ? 'private' : 'shared';
	const priority =
		typeof body.priority === 'number' ? Math.max(1, Math.min(3, Math.round(body.priority))) : 2;
	const [item] = await db
		.insert(christmasWishlistItems)
		.values({
			coupleId: locals.couple.id,
			ownerId: locals.participant.id,
			title,
			note:
				String(body.note ?? '')
					.trim()
					.slice(0, 1000) || null,
			productUrl:
				String(body.productUrl ?? '')
					.trim()
					.slice(0, 2000) || null,
			imageUrl:
				String(body.imageUrl ?? '')
					.trim()
					.slice(0, 2000) || null,
			priority,
			visibility
		})
		.returning();
	return json({ item: { id: item.id, title: item.title } }, { status: 201 });
};

export const PATCH: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = (await request.json()) as { id?: string; title?: string };
	const itemId = String(body.id ?? '');
	const title = String(body.title ?? '')
		.trim()
		.slice(0, 160);
	if (!itemId || !title)
		return json({ error: 'Azonosító és kívánságcím kötelező.' }, { status: 400 });
	const [item] = await db
		.update(christmasWishlistItems)
		.set({ title })
		.where(
			and(
				eq(christmasWishlistItems.id, itemId),
				eq(christmasWishlistItems.coupleId, locals.couple.id),
				eq(christmasWishlistItems.ownerId, locals.participant.id)
			)
		)
		.returning({ id: christmasWishlistItems.id });
	if (!item) return json({ error: 'A kívánság nem található.' }, { status: 404 });
	return json({ updated: true });
};

export const DELETE: RequestHandler = async ({ locals, request }) => {
	if (!locals.participant || !locals.couple)
		return json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
	const body = (await request.json()) as { id?: string };
	const itemId = String(body.id ?? '');
	if (!itemId) return json({ error: 'Hiányzó azonosító.' }, { status: 400 });
	const [item] = await db
		.delete(christmasWishlistItems)
		.where(
			and(
				eq(christmasWishlistItems.id, itemId),
				eq(christmasWishlistItems.coupleId, locals.couple.id),
				eq(christmasWishlistItems.ownerId, locals.participant.id)
			)
		)
		.returning({ id: christmasWishlistItems.id });
	if (!item) return json({ error: 'A kívánság nem található.' }, { status: 404 });
	return json({ deleted: true });
};
