const SENSITIVE_KEYS = new Set([
	'password',
	'passwd',
	'pwd',
	'token',
	'access_token',
	'refresh_token',
	'authorization',
	'auth',
	'cookie',
	'cookies',
	'session_token',
	'session',
	'verification_code',
	'code',
	'codeHash',
	'private_key',
	'secret',
	'api_key',
	'apikey',
	'credentials',
	'ssn',
	'credit_card',
	'card_number',
	'cvv'
]);

const SENSITIVE_PATTERNS: RegExp[] = [
	/^[A-Za-z0-9+/=]{40,}$/,
	/^Bearer\s+/i,
	/^sk[-_]live_/,
	/^pk[-_]live_/,
	/^\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}$/
];

function isSensitiveKey(key: string): boolean {
	return SENSITIVE_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

function isSensitiveValue(value: unknown): boolean {
	if (typeof value !== 'string') return false;
	const trimmed = value.trim();
	if (trimmed.length === 0) return false;
	return SENSITIVE_PATTERNS.some((p) => p.test(trimmed));
}

function maskValue(value: unknown): string {
	if (typeof value !== 'string') return '[REDACTED]';
	if (value.length <= 4) return '****';
	return value.slice(0, 2) + '*'.repeat(Math.min(value.length - 4, 20)) + value.slice(-2);
}

export function sanitize(data: Record<string, unknown>): Record<string, unknown> {
	if (!data || typeof data !== 'object') return {};

	const result: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(data)) {
		if (isSensitiveKey(key)) {
			result[key] = '[REDACTED]';
			continue;
		}

		if (isSensitiveValue(value)) {
			result[key] = maskValue(value);
			continue;
		}

		if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
			result[key] = sanitize(value as Record<string, unknown>);
			continue;
		}

		result[key] = value;
	}

	return result;
}

export function sanitizeError(error: unknown): {
	message: string;
	name: string;
	stack: string | null;
	code: string | null;
} {
	if (error instanceof Error) {
		return {
			message: error.message,
			name: error.name,
			stack: error.stack ?? null,
			code: (error as unknown as Record<string, unknown>).code as string | null
		};
	}

	return {
		message: String(error),
		name: 'Unknown',
		stack: null,
		code: null
	};
}
