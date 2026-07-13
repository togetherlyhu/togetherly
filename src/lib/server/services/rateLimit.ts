interface RateLimitEntry {
	count: number;
	resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

function cleanup() {
	const now = Date.now();
	for (const [key, entry] of store) {
		if (now > entry.resetAt) store.delete(key);
	}
}

setInterval(cleanup, 5 * 60 * 1000);

/**
 * Returns `true` if the request is allowed, `false` if rate-limited.
 */
export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
	const now = Date.now();
	const entry = store.get(key);

	if (!entry || now > entry.resetAt) {
		store.set(key, { count: 1, resetAt: now + windowMs });
		return true;
	}

	if (entry.count >= maxAttempts) return false;

	entry.count++;
	return true;
}

export function resetRateLimit(key: string) {
	store.delete(key);
}
