let enabled = true;
let errorCount = 0;
const MAX_ERRORS_PER_MINUTE = 10;
let windowStart = Date.now();

function canReport(): boolean {
	const now = Date.now();
	if (now - windowStart > 60_000) {
		errorCount = 0;
		windowStart = now;
	}
	return errorCount < MAX_ERRORS_PER_MINUTE;
}

function report(payload: {
	type: string;
	message: string;
	stack?: string;
	route?: string;
	component?: string;
	metadata?: Record<string, unknown>;
}): void {
	if (!enabled || !canReport()) return;
	errorCount++;

	try {
		const body = JSON.stringify({
			...payload,
			userAgent: navigator.userAgent,
			url: window.location.href
		});

		if (navigator.sendBeacon) {
			navigator.sendBeacon('/api/client-errors', new Blob([body], { type: 'application/json' }));
		} else {
			fetch('/api/client-errors', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body,
				keepalive: true
			}).catch(() => {});
		}
	} catch {
		// Never crash the client
	}
}

export function initErrorCapture(): void {
	if (typeof window === 'undefined') return;

	window.addEventListener('error', (event) => {
		report({
			type: 'javascript_error',
			message: event.message || 'Unknown error',
			stack: event.error?.stack,
			route: window.location.pathname,
			metadata: {
				filename: event.filename,
				lineno: event.lineno,
				colno: event.colno
			}
		});
	});

	window.addEventListener('unhandledrejection', (event) => {
		const reason = event.reason;
		report({
			type: 'unhandled_rejection',
			message:
				reason instanceof Error ? reason.message : String(reason ?? 'Unhandled rejection'),
			stack: reason instanceof Error ? reason.stack : undefined,
			route: window.location.pathname
		});
	});
}

export function reportClientError(input: {
	type: string;
	message: string;
	stack?: string;
	component?: string;
	metadata?: Record<string, unknown>;
}): void {
	report({
		...input,
		route: window.location.pathname
	});
}

export function disableErrorCapture(): void {
	enabled = false;
}
