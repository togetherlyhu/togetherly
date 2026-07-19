/**
 * Centralized logging service.
 *
 * Every part of the application should use this service instead of
 * calling console.log() directly. Logs are written to stdout AND
 * persisted to the database. ERROR/CRITICAL logs automatically
 * create admin notifications.
 */
import { env } from '$env/dynamic/private';
import { persistLog } from './dispatcher';
import type { CreateLogInput, LogLevel, LogCategory, LogContext, LogSource } from './types';

const JSON_FORMAT = env.LOG_FORMAT === 'json';

// ─── Console Writer ────────────────────────────────────────────────────────

const LEVEL_COLORS: Record<LogLevel, string> = {
	INFO: '\x1b[34m',
	SUCCESS: '\x1b[32m',
	WARNING: '\x1b[33m',
	ERROR: '\x1b[31m',
	CRITICAL: '\x1b[31;1m',
	AUDIT: '\x1b[35m'
};

const RESET = '\x1b[0m';

function consoleWrite(level: LogLevel, input: CreateLogInput): void {
	const timestamp = new Date().toISOString();
	const category = input.category;
	const event = input.event;

	if (JSON_FORMAT) {
		const entry = {
			timestamp,
			level,
			category,
			event,
			message: input.message,
			...(input.context ? { context: input.context } : {}),
			...(input.metadata ? { metadata: input.metadata } : {})
		};
		const method = level === 'ERROR' || level === 'CRITICAL' ? 'error' : 'log';
		console[method](JSON.stringify(entry));
	} else {
		const color = LEVEL_COLORS[level];
		const prefix = `${color}[${timestamp}] [${level}]${RESET} [${category}] ${event}`;
		const method =
			level === 'ERROR' || level === 'CRITICAL'
				? 'error'
				: level === 'WARNING'
					? 'warn'
					: 'log';

		if (input.message) {
			console[method](`${prefix}: ${input.message}`);
		} else {
			console[method](prefix);
		}

		if (input.error && input.error instanceof Error && input.error.stack) {
			console[method](input.error.stack);
		}
	}
}

// ─── Context Store ─────────────────────────────────────────────────────────

let currentContext: LogContext = {};

export function setLogContext(ctx: LogContext): void {
	currentContext = { ...currentContext, ...ctx };
}

export function clearLogContext(): void {
	currentContext = {};
}

export function getLogContext(): LogContext {
	return { ...currentContext };
}

// ─── Logger API ────────────────────────────────────────────────────────────

interface LogMethodInput {
	category: LogCategory;
	event: string;
	message?: string;
	userId?: string;
	spaceId?: string;
	requestId?: string;
	sessionId?: string;
	ip?: string;
	userAgent?: string;
	route?: string;
	method?: string;
	stackTrace?: string;
	error?: unknown;
	metadata?: Record<string, unknown>;
	source?: LogSource;
}

function buildInput(level: LogLevel, input: LogMethodInput): CreateLogInput {
	const context: LogContext = {
		...currentContext,
		...(input.userId ? { userId: input.userId } : {}),
		...(input.spaceId ? { spaceId: input.spaceId } : {}),
		...(input.requestId ? { requestId: input.requestId } : {}),
		...(input.sessionId ? { sessionId: input.sessionId } : {}),
		...(input.ip ? { ip: input.ip } : {}),
		...(input.userAgent ? { userAgent: input.userAgent } : {}),
		...(input.route ? { route: input.route } : {}),
		...(input.method ? { method: input.method } : {})
	};

	return {
		level,
		category: input.category,
		event: input.event,
		message: input.message,
		stackTrace: input.stackTrace,
		error: input.error,
		metadata: input.metadata,
		source: input.source,
		context
	};
}

export const logger = {
	info(input: LogMethodInput): void {
		const full = buildInput('INFO', input);
		consoleWrite('INFO', full);
		persistLog(full);
	},

	success(input: LogMethodInput): void {
		const full = buildInput('SUCCESS', input);
		consoleWrite('SUCCESS', full);
		persistLog(full);
	},

	warn(input: LogMethodInput): void {
		const full = buildInput('WARNING', input);
		consoleWrite('WARNING', full);
		persistLog(full);
	},

	error(input: LogMethodInput): void {
		const full = buildInput('ERROR', input);
		consoleWrite('ERROR', full);
		persistLog(full);
	},

	critical(input: LogMethodInput): void {
		const full = buildInput('CRITICAL', input);
		consoleWrite('CRITICAL', full);
		persistLog(full);
	},

	audit(input: LogMethodInput): void {
		const full = buildInput('AUDIT', input);
		consoleWrite('AUDIT', full);
		persistLog(full);
	}
};
