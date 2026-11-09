<script lang="ts">
	import { X, RotateCcw, Check, AlertCircle, Upload, Loader } from 'lucide-svelte';
	import type { UploadItem } from '$lib/client/upload';
	import { cancelUpload, retryUpload, removeFromQueue } from '$lib/client/upload';

	let { item }: { item: UploadItem } = $props();

	function formatFileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function isImage(file: File): boolean {
		return file.type.startsWith('image/');
	}

	let previewUrl = $state<string | null>(null);

	$effect(() => {
		if (isImage(item.file)) {
			const url = URL.createObjectURL(item.file);
			previewUrl = url;
			return () => URL.revokeObjectURL(url);
		}
		return undefined;
	});
</script>

<div class="upload-item">
	<div class="preview">
		{#if previewUrl}
			<img src={previewUrl} alt={item.file.name} class="h-12 w-12 rounded-lg object-cover" />
		{:else}
			<div class="flex h-12 w-12 items-center justify-center rounded-lg bg-mist-100">
				<Upload class="h-5 w-5 text-ink-400" />
			</div>
		{/if}
	</div>

	<div class="info">
		<div class="flex items-center justify-between gap-2">
			<p class="truncate text-sm font-medium text-ink-900">{item.file.name}</p>
			<div class="flex items-center gap-1">
				{#if item.status === 'completed'}
					<span class="flex h-5 w-5 items-center justify-center rounded-full bg-green-100">
						<Check class="h-3 w-3 text-green-600" />
					</span>
				{:else if item.status === 'failed'}
					<button
						type="button"
						class="action-btn hover:bg-mist-100"
						onclick={() => retryUpload(item.id)}
						title="Retry"
					>
						<RotateCcw class="h-3.5 w-3.5" />
					</button>
				{/if}

				{#if item.status !== 'completed'}
					<button
						type="button"
						class="action-btn hover:bg-red-50 hover:text-red-500"
						onclick={() => item.status === 'failed' ? removeFromQueue(item.id) : cancelUpload(item.id)}
						title="Törlés"
					>
						<X class="h-3.5 w-3.5" />
					</button>
				{/if}
			</div>
		</div>

		<div class="mt-1 flex items-center gap-2">
			<span class="text-xs text-ink-400">{formatFileSize(item.file.size)}</span>
			{#if item.status === 'uploading'}
				<span class="text-xs text-blush-500">{item.progress}%</span>
			{/if}
			{#if item.status === 'completed'}
				<span class="processing-badge">
					<Loader class="h-3 w-3 animate-spin" />
					Feldolgozás...
				</span>
			{/if}
		</div>

		{#if item.status === 'uploading' || item.status === 'completing'}
			<div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-mist-100">
				<div
					class="h-full rounded-full bg-gradient-to-r from-blush-400 to-rosegold-500 transition-all duration-300 ease-out"
					style:width="{item.progress}%"
				></div>
			</div>
		{/if}

		{#if item.status === 'failed' && item.error}
			<div class="mt-1.5 flex items-center gap-1 text-xs text-red-500">
				<AlertCircle class="h-3 w-3" />
				<span>{item.error}</span>
			</div>
		{/if}
	</div>
</div>

<style>
	.upload-item {
		display: flex;
		gap: 0.75rem;
		padding: 0.75rem;
		border-radius: 0.75rem;
		transition: background 0.15s;
	}

	.upload-item:hover {
		background: var(--color-mist-50);
	}

	.preview {
		flex-shrink: 0;
	}

	.info {
		flex: 1;
		min-width: 0;
	}

	.action-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: none;
		background: transparent;
		color: var(--color-ink-400);
		cursor: pointer;
		transition: all 0.15s;
	}

	.processing-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.7rem;
		font-weight: 500;
		color: var(--color-blush-500);
	}
</style>
