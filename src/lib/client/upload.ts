import { writable, derived, get } from 'svelte/store';
import { toastStore } from '$lib/stores/toast.svelte';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface UploadItem {
	id: string;
	file: File;
	entityType: string;
	entityId?: string;
	status:
		'queued' | 'initializing' | 'uploading' | 'completing' | 'completed' | 'failed' | 'cancelled';
	progress: number;
	speed?: number;
	error?: string;
	fileId?: string;
	uploadSessionId?: string;
	r2UploadId?: string;
	key?: string;
	partSize?: number;
	totalParts?: number;
	presignedUrls?: { partNumber: number; url: string; expiresAt: string }[];
	completedParts: { partNumber: number; etag: string }[];
	retryCount: number;
	fileName: string;
	fileSize: number;
	fileType: string;
}

interface InitResponse {
	fileId: string;
	uploadSessionId: string;
	r2UploadId: string;
	key: string;
	partSize: number;
	totalParts: number;
	presignedUrls: { partNumber: number; url: string; expiresAt: string }[];
}

interface PersistedUpload {
	id: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	entityType: string;
	entityId?: string;
	fileId?: string;
	uploadSessionId?: string;
	completedParts: { partNumber: number; etag: string }[];
	progress: number;
	timestamp: number;
}

const STORAGE_KEY = 'togetherly_uploads';
const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

// ─── State ─────────────────────────────────────────────────────────────────

export const onFilesChanged = writable(0);

const MAX_CONCURRENT = 3;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY = 1000;

let uploadCounter = 0;

function createUploadId(): string {
	return `upload_${Date.now()}_${++uploadCounter}`;
}

export const uploadQueue = writable<UploadItem[]>([]);

export const uploadingCount = derived(
	uploadQueue,
	($queue) =>
		$queue.filter((item) => item.status === 'uploading' || item.status === 'initializing').length
);

export const canStartNext = derived(uploadingCount, ($count) => $count < MAX_CONCURRENT);

// ─── LocalStorage Persistence ──────────────────────────────────────────────

function persistUploads(): void {
	const queue = get(uploadQueue);
	const toPersist: PersistedUpload[] = queue
		.filter(
			(item) => item.status !== 'completed' && item.status !== 'cancelled' && item.uploadSessionId
		)
		.map((item) => ({
			id: item.id,
			fileName: item.fileName,
			fileSize: item.fileSize,
			fileType: item.fileType,
			entityType: item.entityType,
			entityId: item.entityId,
			fileId: item.fileId,
			uploadSessionId: item.uploadSessionId,
			completedParts: item.completedParts,
			progress: item.progress,
			timestamp: Date.now()
		}));

	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
	} catch {
		// localStorage full or unavailable
	}
}

function loadPersistedUploads(): PersistedUpload[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];

		const parsed: PersistedUpload[] = JSON.parse(raw);
		const now = Date.now();

		const valid = parsed.filter(
			(item) => now - item.timestamp < STALE_THRESHOLD_MS && item.uploadSessionId
		);

		if (valid.length !== parsed.length) {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
		}

		return valid;
	} catch {
		return [];
	}
}

function clearPersistedUploads(): void {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		// ignore
	}
}

export async function resumePersistedUploads(): Promise<void> {
	if (typeof window === 'undefined') return;

	const persisted = loadPersistedUploads();
	if (persisted.length === 0) return;

	for (const item of persisted) {
		try {
			const response = await fetch('/api/upload/resume', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ uploadSessionId: item.uploadSessionId })
			});

			if (!response.ok) {
				clearStalePersistedUpload(item.id);
				continue;
			}

			const data: {
				completedParts: { partNumber: number; etag: string; size: number }[];
				presignedUrls: { partNumber: number; url: string; expiresAt: string }[];
			} = await response.json();

			const uploadItem: UploadItem = {
				id: item.id,
				file: new File([], item.fileName, { type: item.fileType }),
				entityType: item.entityType,
				entityId: item.entityId,
				status: 'failed',
				progress: item.progress,
				fileId: item.fileId,
				uploadSessionId: item.uploadSessionId,
				completedParts: item.completedParts,
				retryCount: 0,
				fileName: item.fileName,
				fileSize: item.fileSize,
				fileType: item.fileType
			};

			uploadQueue.update((queue) => [...queue, uploadItem]);
		} catch {
			clearStalePersistedUpload(item.id);
		}
	}
}

function clearStalePersistedUpload(uploadId: string): void {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return;
		const parsed: PersistedUpload[] = JSON.parse(raw);
		const filtered = parsed.filter((item) => item.id !== uploadId);
		localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
	} catch {
		// ignore
	}
}

// ─── Upload Management ─────────────────────────────────────────────────────

export function addToQueue(file: File, entityType: string, entityId?: string): string {
	const id = createUploadId();
	const item: UploadItem = {
		id,
		file,
		entityType,
		entityId,
		status: 'queued',
		progress: 0,
		completedParts: [],
		retryCount: 0,
		fileName: file.name,
		fileSize: file.size,
		fileType: file.type
	};

	uploadQueue.update((queue) => [...queue, item]);
	processQueue();
	return id;
}

export function cancelUpload(uploadId: string): void {
	uploadQueue.update((queue) => {
		const item = queue.find((u) => u.id === uploadId);
		if (item && (item.status === 'queued' || item.status === 'uploading')) {
			item.status = 'cancelled';

			if (item.uploadSessionId) {
				fetch('/api/upload/cancel', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ uploadSessionId: item.uploadSessionId })
				}).catch(() => {});
			}
		}
		return queue;
	});
	persistUploads();
	processQueue();
}

export function removeFromQueue(uploadId: string): void {
	uploadQueue.update((queue) => queue.filter((u) => u.id !== uploadId));
	persistUploads();
	processQueue();
}

export function retryUpload(uploadId: string): void {
	uploadQueue.update((queue) => {
		const item = queue.find((u) => u.id === uploadId);
		if (item && item.status === 'failed') {
			item.status = 'queued';
			item.progress = 0;
			item.error = undefined;
			item.completedParts = [];
			item.retryCount = 0;
		}
		return queue;
	});
	processQueue();
}

export function removeCompleted(): void {
	uploadQueue.update((queue) =>
		queue.filter((item) => item.status !== 'completed' && item.status !== 'cancelled')
	);
	persistUploads();
}

export function retryAllFailed(): void {
	uploadQueue.update((queue) => {
		for (const item of queue) {
			if (item.status === 'failed') {
				item.status = 'queued';
				item.progress = 0;
				item.error = undefined;
				item.completedParts = [];
				item.retryCount = 0;
			}
		}
		return queue;
	});
	processQueue();
}

export function cancelAllActive(): void {
	uploadQueue.update((queue) => {
		for (const item of queue) {
			if (
				item.status === 'queued' ||
				item.status === 'uploading' ||
				item.status === 'initializing'
			) {
				item.status = 'cancelled';
				if (item.uploadSessionId) {
					fetch('/api/upload/cancel', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ uploadSessionId: item.uploadSessionId })
					}).catch(() => {});
				}
			}
		}
		return queue;
	});
	persistUploads();
}

export function clearQueue(): void {
	uploadQueue.update((queue) => {
		for (const item of queue) {
			if (item.status !== 'completed') {
				cancelUpload(item.id);
			}
		}
		return [];
	});
	clearPersistedUploads();
}

// ─── Queue Processing ──────────────────────────────────────────────────────

function processQueue(): void {
	const queue = get(uploadQueue);
	const uploading = queue.filter((u) => u.status === 'uploading' || u.status === 'initializing');
	const queued = queue.filter((u) => u.status === 'queued');

	const slotsAvailable = MAX_CONCURRENT - uploading.length;
	const toStart = queued.slice(0, slotsAvailable);

	for (const item of toStart) {
		startUpload(item.id);
	}
}

async function startUpload(uploadId: string): Promise<void> {
	const queue = get(uploadQueue);
	const item = queue.find((u) => u.id === uploadId);
	if (!item || item.status !== 'queued') return;

	updateItem(uploadId, { status: 'initializing' });

	try {
		const initResponse = await initUpload(item);

		updateItem(uploadId, {
			uploadSessionId: initResponse.uploadSessionId,
			r2UploadId: initResponse.r2UploadId,
			key: initResponse.key,
			partSize: initResponse.partSize,
			totalParts: initResponse.totalParts,
			presignedUrls: initResponse.presignedUrls,
			fileId: initResponse.fileId,
			status: 'uploading'
		});

		persistUploads();
		await uploadParts(uploadId, initResponse);
	} catch (err) {
		handleUploadError(uploadId, err);
	}
}

async function initUpload(item: UploadItem): Promise<InitResponse> {
	const maxRetries = 5;
	let attempt = 0;
	while (true) {
		const response = await fetch('/api/upload/init', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				fileName: item.file.name,
				fileSize: item.file.size,
				mimeType: item.file.type,
				entityType: item.entityType,
				entityId: item.entityId
			})
		});

		if (response.ok) {
			return response.json();
		}

		if (response.status === 429 && attempt < maxRetries) {
			attempt++;
			const delay = 1000 * Math.pow(2, attempt);
			await new Promise((resolve) => setTimeout(resolve, delay));
			continue;
		}

		const data = await response.json().catch(() => ({ error: 'Failed to initialize upload' }));
		throw new Error(data.error || 'Failed to initialize upload');
	}
}

async function uploadParts(uploadId: string, initResponse: InitResponse): Promise<void> {
	const queue = get(uploadQueue);
	const item = queue.find((u) => u.id === uploadId);
	if (!item || item.status !== 'uploading') return;

	const { file, presignedUrls, partSize } = {
		file: item.file,
		presignedUrls: initResponse.presignedUrls,
		partSize: initResponse.partSize
	};

	const uploadSessionId = initResponse.uploadSessionId;

	const completedParts: { partNumber: number; etag: string }[] = [];
	let uploadedBytes = 0;
	const startTime = Date.now();

	const concurrentLimit = 3;
	const partBatches: (typeof presignedUrls)[] = [];

	for (let i = 0; i < presignedUrls.length; i += concurrentLimit) {
		partBatches.push(presignedUrls.slice(i, i + concurrentLimit));
	}

	for (const batch of partBatches) {
		const currentQueue = get(uploadQueue);
		const currentItem = currentQueue.find((u) => u.id === uploadId);
		if (!currentItem || currentItem.status === 'cancelled') return;

		const results = await Promise.all(
			batch.map(async (partInfo) => {
				const start = (partInfo.partNumber - 1) * partSize;
				const end = Math.min(start + partSize, file.size);
				const chunk = file.slice(start, end);

				const response = await uploadPartWithRetry(
					uploadSessionId,
					chunk,
					partInfo.partNumber,
					uploadId
				);

				return {
					partNumber: partInfo.partNumber,
					etag: response.etag,
					chunkSize: end - start
				};
			})
		);

		for (const result of results) {
			completedParts.push({
				partNumber: result.partNumber,
				etag: result.etag
			});
			uploadedBytes += result.chunkSize;
		}

		const progress = Math.round((uploadedBytes / file.size) * 100);
		const elapsed = (Date.now() - startTime) / 1000;
		const speed = elapsed > 0 ? uploadedBytes / elapsed : 0;
		updateItem(uploadId, { completedParts, progress, speed });
		persistUploads();
	}

	const currentItem = get(uploadQueue).find((u) => u.id === uploadId);
	if (!currentItem || currentItem.status === 'cancelled') {
		processQueue();
		return;
	}

	updateItem(uploadId, { status: 'completing' });

	try {
		const completeResponse = await fetch('/api/upload/complete', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				uploadSessionId: initResponse.uploadSessionId,
				parts: completedParts
			})
		});

		if (!completeResponse.ok) {
			const data = await completeResponse.json();
			throw new Error(data.error || 'Failed to complete upload');
		}

		updateItem(uploadId, { status: 'completed', progress: 100 });
		persistUploads();
		processQueue();

		if (initResponse.fileId) {
			pollProcessingStatus(uploadId, initResponse.fileId);
		}
	} catch (err) {
		handleUploadError(uploadId, err);
	}
}

async function pollProcessingStatus(uploadId: string, fileId: string): Promise<void> {
	const maxAttempts = 60;
	const intervalMs = 2000;

	for (let i = 0; i < maxAttempts; i++) {
		await new Promise((resolve) => setTimeout(resolve, intervalMs));

		const queue = get(uploadQueue);
		const item = queue.find((u) => u.id === uploadId);
		if (!item || item.status !== 'completed') return;

		try {
			const response = await fetch(`/api/files/${fileId}/processing`);
			if (!response.ok) continue;

			const data = await response.json();
			if (data.processingStatus === 'completed' || data.processingStatus === 'failed') {
				onFilesChanged.update((n) => n + 1);
				removeFromQueue(uploadId);
				if (data.processingStatus === 'completed') {
					toastStore.push('Fájl feldolgozva és készen áll.', { variant: 'success' });
				} else {
					toastStore.push('Fájl feldolgozása sikertelen.', { variant: 'error' });
				}
				return;
			}
		} catch {
			continue;
		}
	}
}

async function uploadPartWithRetry(
	uploadSessionId: string,
	chunk: Blob,
	partNumber: number,
	uploadId: string
): Promise<{ etag: string }> {
	const maxRetries = MAX_RETRIES;

	for (let attempt = 0; attempt <= maxRetries; attempt++) {
		try {
			const response = await uploadPart(uploadSessionId, chunk, partNumber);
			return response;
		} catch (err) {
			if (attempt === maxRetries) throw err;

			const queue = get(uploadQueue);
			const item = queue.find((u) => u.id === uploadId);
			if (!item || item.status === 'cancelled') throw new Error('Upload cancelled');

			const delay = RETRY_BASE_DELAY * Math.pow(2, attempt);
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}

	throw new Error('Upload failed after max retries');
}

async function uploadPart(
	uploadSessionId: string,
	chunk: Blob,
	partNumber: number
): Promise<{ etag: string }> {
	const formData = new FormData();
	formData.append('uploadSessionId', uploadSessionId);
	formData.append('partNumber', String(partNumber));
	formData.append('chunk', chunk, 'part');

	const response = await fetch('/api/upload/proxy', {
		method: 'POST',
		body: formData
	});

	if (!response.ok) {
		const data = await response.json().catch(() => ({ error: 'Unknown error' }));
		throw new Error(data.error || `Upload failed: ${response.status}`);
	}

	const result = await response.json();
	return { etag: result.etag };
}

function handleUploadError(uploadId: string, err: unknown): void {
	const message = err instanceof Error ? err.message : 'Unknown error';

	updateItem(uploadId, {
		status: 'failed',
		error: message
	});

	persistUploads();
	processQueue();
}

function updateItem(uploadId: string, updates: Partial<UploadItem>): void {
	uploadQueue.update((queue) => {
		const item = queue.find((u) => u.id === uploadId);
		if (item) {
			Object.assign(item, updates);
		}
		return queue;
	});
}
