import { addSSEListener } from '$lib/server/services/logging/dispatcher';
import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { db } from '$lib/server/db';
import { participants } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from '@sveltejs/kit';

const clients = new Set<ReadableStreamDefaultController>();
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

function startHeartbeat(): void {
	if (heartbeatTimer) return;
	heartbeatTimer = setInterval(() => {
		for (const controller of clients) {
			try {
				controller.enqueue('data: {"type":"heartbeat"}\n\n');
			} catch {
				clients.delete(controller);
			}
		}
	}, 30_000);
}

export const GET: RequestHandler = async ({ cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) {
		return new Response('Unauthorized', { status: 401 });
	}

	const result = await validateSession(sessionToken);
	if (!result) {
		return new Response('Unauthorized', { status: 401 });
	}

	if (result.participant.role !== 'admin') {
		return new Response('Forbidden', { status: 403 });
	}

	const stream = new ReadableStream({
		start(controller) {
			controller.enqueue('data: {"type":"connected"}\n\n');
			clients.add(controller);
			startHeartbeat();

			const unsubscribe = addSSEListener((event) => {
				try {
					const data = JSON.stringify(event);
					controller.enqueue(`data: ${data}\n\n`);
				} catch {
					clients.delete(controller);
				}
			});

			controller.close = (() => {
				clients.delete(controller);
				unsubscribe();
				if (clients.size === 0 && heartbeatTimer) {
					clearInterval(heartbeatTimer);
					heartbeatTimer = null;
				}
			}) as typeof controller.close;
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			'Connection': 'keep-alive',
			'X-Accel-Buffering': 'no'
		}
	});
};
