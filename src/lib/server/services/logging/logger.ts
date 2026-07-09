/**
 * Minimal leveled logger. No external dependency (e.g. pino) — this project
 * intentionally stays lightweight and Docker-friendly (plain stdout/stderr
 * lines are all a small self-hosted app needs).
 */
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function write(level: LogLevel, message: string, meta?: Record<string, unknown>) {
	const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}`;
	const consoleMethod = level === 'debug' ? 'debug' : level;
	if (meta) {
		console[consoleMethod](line, meta);
	} else {
		console[consoleMethod](line);
	}
}

export const logger = {
	debug: (message: string, meta?: Record<string, unknown>) => write('debug', message, meta),
	info: (message: string, meta?: Record<string, unknown>) => write('info', message, meta),
	warn: (message: string, meta?: Record<string, unknown>) => write('warn', message, meta),
	error: (message: string, meta?: Record<string, unknown>) => write('error', message, meta)
};
