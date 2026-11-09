import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { logger } from '$lib/server/services/logging/logger';

const ALLOWED_TYPES = new Set([
	'javascript_error',
	'unhandled_rejection',
	'api_failure',
	'component_crash',
	'hydration_error',
	'image_load_failure',
	'upload_failure',
	'network_failure',
	'validation_error'
]);

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();

		const { type, message, stack, route, url, component, metadata } = body;

		if (!type || !ALLOWED_TYPES.has(type)) {
			return json({ ok: false, error: 'Invalid error type' }, { status: 400 });
		}

		if (!message || typeof message !== 'string') {
			return json({ ok: false, error: 'Missing message' }, { status: 400 });
		}

		const lowerMsg = message.toLowerCase();
		if (lowerMsg.includes('navigation aborted') || lowerMsg.includes('abort')) {
			return json({ ok: true });
		}

		logger.error({
			category: 'API',
			event: `Client ${type}`,
			message: message.slice(0, 500),
			source: 'client',
			stackTrace: typeof stack === 'string' ? stack.slice(0, 2000) : undefined,
			metadata: {
				clientType: type,
				component,
				clientRoute: route,
				clientUrl: url,
				...(metadata && typeof metadata === 'object' ? { clientMetadata: metadata } : {})
			}
		});

		return json({ ok: true });
	} catch {
		return json({ ok: false, error: 'Invalid request' }, { status: 400 });
	}
};
