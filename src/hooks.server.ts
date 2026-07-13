import type { Handle } from '@sveltejs/kit';
import { ensureMigrations } from '$lib/server/db/migrate';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { db } from '$lib/server/db';
import { couples } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { logger } from '$lib/server/services/logging/logger';

await ensureMigrations();

export const handle: Handle = async ({ event, resolve }) => {
	const sessionToken = event.cookies.get(SESSION_COOKIE_NAME);

	if (sessionToken) {
		try {
			const result = await validateSession(sessionToken);

			if (result) {
				event.locals.participant = result.participant;

				if (result.participant.coupleId) {
					const [couple] = await db
						.select()
						.from(couples)
						.where(eq(couples.id, result.participant.coupleId))
						.limit(1);
					event.locals.couple = couple ?? null;
				}
			} else {
				event.locals.participant = null;
				event.locals.couple = null;
				event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
			}
		} catch (err) {
			logger.error('Session validation failed', { error: String(err) });
			event.locals.participant = null;
			event.locals.couple = null;
			event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
		}
	} else {
		event.locals.participant = null;
		event.locals.couple = null;
	}

	return resolve(event);
};
