import type { Handle } from '@sveltejs/kit';
import { redirect } from '@sveltejs/kit';
import { checkDatabaseConnection } from '$lib/server/db/healthCheck';
import { ensureMigrations } from '$lib/server/db/migrate';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { db } from '$lib/server/db';
import { couples } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { logger, setLogContext } from '$lib/server/services/logging/logger';
import { getSetting } from '$lib/server/config/settings';
import { startCleanupScheduler } from '$lib/server/services/cleanup';

await checkDatabaseConnection(3, 5000);
await ensureMigrations();
await getSetting('baseUrl');
startCleanupScheduler();

const MAINTENANCE_WHITELIST = ['/auth', '/maintenance', '/api/health', '/admin'];

export const handle: Handle = async ({ event, resolve }) => {
	const requestId = crypto.randomUUID();
	event.locals.requestId = requestId;

	const forwarded = event.request.headers.get('x-forwarded-for');
	let ip = forwarded?.split(',')[0]?.trim() ?? 'unknown';
	if (ip === 'unknown') {
		try {
			ip = event.getClientAddress?.() ?? 'unknown';
		} catch {
			ip = 'unknown';
		}
	}
	const userAgent = event.request.headers.get('user-agent') ?? 'unknown';

	event.locals.ip = ip;
	event.locals.userAgent = userAgent;

	setLogContext({
		requestId,
		ip,
		userAgent,
		route: event.url.pathname,
		method: event.request.method
	});

	const sessionToken = event.cookies.get(SESSION_COOKIE_NAME);

	if (sessionToken) {
		try {
			const result = await validateSession(sessionToken);

			if (result) {
				event.locals.participant = result.participant;
				event.locals.isAdmin = result.participant.role === 'admin';

				if (event.locals.isAdmin) {
					try {
						const { getAdminPermissions } = await import('$lib/server/services/admin');
						event.locals.adminPermissions = await getAdminPermissions(
							result.participant.id,
							result.participant.role
						);
					} catch {
						event.locals.adminPermissions = [];
					}
				} else {
					event.locals.adminPermissions = [];
				}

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
				event.locals.isAdmin = false;
				event.locals.adminPermissions = [];
				event.locals.adminPermissions = [];
				event.cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
			}
		} catch (err) {
			logger.warn({
				category: 'Authentication',
				event: 'Session validation error (transient)',
				error: err
			});
			event.locals.participant = null;
			event.locals.couple = null;
			event.locals.isAdmin = false;
			event.locals.adminPermissions = [];
		}
	} else {
		event.locals.participant = null;
		event.locals.couple = null;
		event.locals.isAdmin = false;
		event.locals.adminPermissions = [];
	}

	// Maintenance mode — blocks all non-admin, non-whitelisted requests
	if (!event.locals.isAdmin) {
		let maintenanceMode = false;
		try {
			maintenanceMode = await getSetting('maintenanceMode');
		} catch {
			logger.warn({ category: 'System', event: 'Could not check maintenance mode, skipping' });
		}
		if (maintenanceMode) {
			const path = event.url.pathname;
			const isWhitelisted = MAINTENANCE_WHITELIST.some((prefix) => path.startsWith(prefix));

			if (!isWhitelisted) {
				const acceptsJson =
					event.request.headers.get('accept')?.includes('application/json') ||
					event.request.headers.get('content-type')?.includes('application/json');

				if (acceptsJson || event.request.method !== 'GET') {
					return new Response(JSON.stringify({ error: 'Karbantartás alatt.' }), {
						status: 503,
						headers: { 'Content-Type': 'application/json' }
					});
				}
				throw redirect(302, '/maintenance');
			}
		}
	}

	return resolve(event);
};
