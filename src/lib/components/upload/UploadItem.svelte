<script lang="ts">
	import { X, RotateCcw, Check, AlertCircle, Upload, Loader } from 'lucide-svelte';
	import type { UploadItem as UploadItemType } from '$lib/client/upload';
	import { cancelUpload, retryUpload, removeFromQueue } from '$lib/client/upload';
	import { cn } from '$lib/utils/cn';
	import UploadStatusBadge from './UploadStatusBadge.svelte';

	let { item }: { item: UploadItemType } = $props();

	function formatFileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	let previewUrl = $state<string | null>(null);

	$effect(() => {
		if (item.file.type.startsWith('image/')) {
			const url = URL.createObjectURL(item.file);
			previewUrl = url;
			return () => URL.revokeObjectURL(url);
		}
		return undefined;
	});
</script>

<div class="flex gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2">
	<div class="shrink-0">
		{#if previewUrl}
			<img src={previewUrl} alt={item.file.name} class="h-12 w-12 rounded-lg object-cover" />
		{:else}
			<div class="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-2">
				<Upload class="h-5 w-5 text-text-muted" />
			</div>
		{/if}
	</div>

	<div class="min-w-0 flex-1">
		<div class="flex items-center justify-between gap-2">
			<p class="truncate text-sm font-medium text-text-primary">{item.file.name}</p>
			<div class="flex items-center gap-1">
				{#if item.status === 'failed'}
					<button
						type="button"
						class="flex h-7 w-7 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned"
						onclick={() => retryUpload(item.id)}
						title="Újra"
						aria-label="Újra"
					>
						<RotateCcw class="h-3.5 w-3.5" />
					</button>
				{/if}

				{#if item.status !== 'completed'}
					<button
						type="button"
						class="flex h-7 w-7 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-status-cancelled-muted hover:text-status-cancelled"
						onclick={() =>
							item.status === 'failed' ? removeFromQueue(item.id) : cancelUpload(item.id)}
						title="Törlés"
						aria-label="Törlés"
					>
						<X class="h-3.5 w-3.5" />
					</button>
				{/if}
			</div>
		</div>

		<div class="mt-1 flex items-center gap-2">
			<span class="text-xs text-text-muted">{formatFileSize(item.file.size)}</span>
			{#if item.status === 'uploading'}
				<span class="text-xs font-medium text-status-planned">{item.progress}%</span>
			{/if}
			{#if item.status === 'completed'}
				<span class="inline-flex items-center gap-1 text-xs font-medium text-status-completed">
					<Loader class="h-3 w-3 animate-spin" />
					Feldolgozás...
				</span>
			{/if}
			<UploadStatusBadge status={item.status} />
		</div>

		{#if item.status === 'uploading' || item.status === 'completing'}
			<div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
				<div
					class="h-full rounded-full bg-gradient-to-r from-status-planned to-status-idea transition-all duration-300 ease-out"
					style:width="{item.progress}%"
				></div>
			</div>
		{/if}

		{#if item.status === 'failed' && item.error}
			<div class="mt-1.5 flex items-center gap-1 text-xs text-status-cancelled">
				<AlertCircle class="h-3 w-3" />
				<span>{item.error}</span>
			</div>
		{/if}
	</div>
</div>
