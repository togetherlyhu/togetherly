import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { db } from '$lib/server/db';
import { changelogReads, changelogEntries } from '$lib/server/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export const GET: RequestHandler = async ({ cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result) return json({ error: 'Unauthorized' }, { status: 401 });

	const participantId = result.participant.id;

	const latestEntry = await db
		.select()
		.from(changelogEntries)
		.where(eq(changelogEntries.status, 'published'))
		.orderBy(desc(changelogEntries.publishedAt))
		.limit(1)
		.then((rows) => rows[0] ?? null);

	if (!latestEntry) {
		return json({ unreadCount: 0, latestEntry: null, shouldShowPopup: false });
	}

	const [readRecord] = await db
		.select()
		.from(changelogReads)
		.where(
			and(
				eq(changelogReads.participantId, participantId),
				eq(changelogReads.changelogEntryId, latestEntry.id)
			)
		)
		.limit(1);

	const hasReadLatest = !!readRecord;

	return json({
		unreadCount: hasReadLatest ? 0 : 1,
		latestEntry: hasReadLatest ? null : latestEntry,
		shouldShowPopup: !hasReadLatest && latestEntry.showPopup
	});
};

export const POST: RequestHandler = async ({ request, cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return json({ error: 'Unauthorized' }, { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result) return json({ error: 'Unauthorized' }, { status: 401 });

	const participantId = result.participant.id;

	const body = await request.json();
	const { entryId } = body;

	if (!entryId) return json({ error: 'Hiányzó entryId' }, { status: 400 });

	const [existing] = await db
		.select()
		.from(changelogReads)
		.where(
			and(
				eq(changelogReads.participantId, participantId),
				eq(changelogReads.changelogEntryId, entryId)
			)
		)
		.limit(1);

	if (!existing) {
		await db.insert(changelogReads).values({
			participantId,
			changelogEntryId: entryId
		});
	}

	return json({ success: true });
};
