/**
 * Minimal leveled logger with optional structured JSON output.
 * No external dependency (e.g. pino) — this project intentionally stays
 * lightweight and Docker-friendly (plain stdout/stderr lines are all a
 * small self-hosted app needs).
 *
 * Set LOG_FORMAT=json for structured output (useful for log aggregators).
 */
import { env } from '$env/dynamic/private';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const JSON_FORMAT = env.LOG_FORMAT === 'json';

function write(level: LogLevel, message: string, meta?: Record<string, unknown>) {
	const timestamp = new Date().toISOString();

	if (JSON_FORMAT) {
		const entry = {
			timestamp,
			level,
			message,
			...(meta ? { meta } : {})
		};
		const consoleMethod = level === 'debug' ? 'debug' : level;
		console[consoleMethod](JSON.stringify(entry));
	} else {
		const line = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
		const consoleMethod = level === 'debug' ? 'debug' : level;
		if (meta) {
			console[consoleMethod](line, meta);
		} else {
			console[consoleMethod](line);
		}
	}
}

export const logger = {
	debug: (message: string, meta?: Record<string, unknown>) => write('debug', message, meta),
	info: (message: string, meta?: Record<string, unknown>) => write('info', message, meta),
	warn: (message: string, meta?: Record<string, unknown>) => write('warn', message, meta),
	error: (message: string, meta?: Record<string, unknown>) => write('error', message, meta)
};
