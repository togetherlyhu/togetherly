export type LogLevel = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' | 'CRITICAL' | 'AUDIT';

export type LogSource = 'server' | 'client';

export type LogCategory =
	| 'Authentication'
	| 'Space'
	| 'Date'
	| 'Memory'
	| 'Upload'
	| 'Processing'
	| 'Invitation'
	| 'Email'
	| 'Notification'
	| 'Payment'
	| 'Admin'
	| 'API'
	| 'Database'
	| 'Storage'
	| 'System'
	| 'Security'
	| 'Validation';

export interface LogContext {
	userId?: string;
	spaceId?: string;
	requestId?: string;
	sessionId?: string;
	ip?: string;
	userAgent?: string;
	route?: string;
	method?: string;
}

export interface CreateLogInput {
	level: LogLevel;
	category: LogCategory;
	event: string;
	message?: string;
	stackTrace?: string;
	error?: unknown;
	metadata?: Record<string, unknown>;
	context?: LogContext;
	source?: LogSource;
}

export interface LogEntry {
	id: string;
	timestamp: Date;
	level: LogLevel;
	category: LogCategory;
	source: LogSource;
	event: string;
	message: string | null;
	userId: string | null;
	spaceId: string | null;
	requestId: string | null;
	sessionId: string | null;
	ip: string | null;
	userAgent: string | null;
	route: string | null;
	method: string | null;
	stackTrace: string | null;
	metadata: Record<string, unknown> | null;
	resolved: boolean;
	resolvedBy: string | null;
	createdAt: Date;
}

export interface CreateNotificationInput {
	type: 'error' | 'critical' | 'audit';
	logId?: string;
	title: string;
	message: string;
	severity: LogLevel;
	userId?: string;
	spaceId?: string;
	route?: string;
}

export interface SSEEvent {
	type:
		| 'log'
		| 'notification'
		| 'notification_read'
		| 'notification_read_all'
		| 'notification_deleted'
		| 'notification_deleted_all'
		| 'log_resolved';
	payload: unknown;
}
