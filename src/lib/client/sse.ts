import { browser } from '$app/environment';

type SSEMessageHandler = (data: Record<string, unknown>) => void;

class SSEClient {
	private eventSource: EventSource | null = null;
	private handlers = new Map<string, SSEMessageHandler[]>();
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private reconnectDelay = 1000;
	private maxReconnectDelay = 30000;

	connect(): void {
		if (!browser || this.eventSource) return;

		try {
			this.eventSource = new EventSource('/api/events');

			this.eventSource.onmessage = (event) => {
				try {
					const data = JSON.parse(event.data);
					const type = data.type as string;
					const handlers = this.handlers.get(type) ?? [];
					for (const handler of handlers) {
						handler(data.payload ?? data);
					}
				} catch {
					// Ignore malformed messages
				}
			};

			this.eventSource.onerror = () => {
				this.eventSource?.close();
				this.eventSource = null;
				this.scheduleReconnect();
			};

			this.reconnectDelay = 1000;
		} catch {
			this.scheduleReconnect();
		}
	}

	disconnect(): void {
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
		this.eventSource?.close();
		this.eventSource = null;
	}

	on(type: string, handler: SSEMessageHandler): () => void {
		const existing = this.handlers.get(type) ?? [];
		existing.push(handler);
		this.handlers.set(type, existing);

		if (!this.eventSource) this.connect();

		return () => {
			const list = this.handlers.get(type) ?? [];
			this.handlers.set(
				type,
				list.filter((h) => h !== handler)
			);
		};
	}

	private scheduleReconnect(): void {
		if (this.reconnectTimer) return;
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null;
			this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
			this.connect();
		}, this.reconnectDelay);
	}
}

export const sseClient = new SSEClient();
