<script lang="ts">
	export interface MediaItem {
		id: string;
		originalName: string;
		mimeType: string;
		previewUrl?: string | null;
		largeUrl?: string | null;
		originalUrl?: string | null;
		uploaderName?: string | null;
		uploaderAvatarUrl?: string | null;
	}
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import { Maximize2, Trash2, Download } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	let {
		files = [],
		ondelete = undefined,
		onopen = undefined,
		showActions = true,
		selectionMode = false,
		selected = new Set<string>(),
		onselect = undefined
	}: {
		files: MediaItem[];
		ondelete?: (fileId: string) => void;
		onopen?: (file: MediaItem) => void;
		showActions?: boolean;
		selectionMode?: boolean;
		selected?: Set<string>;
		onselect?: (fileId: string) => void;
	} = $props();

	function isVideo(file: MediaItem): boolean {
		return file.mimeType.startsWith('video/');
	}
</script>

{#if files.length === 0}
	<div class="flex items-center justify-center py-12 text-sm text-text-muted">
		Nincsenek még fájlok
	</div>
{:else}
	<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
		{#each files as file (file.id)}
			<div
				class="group relative aspect-square overflow-hidden rounded-xl bg-surface-2 transition-transform duration-200 hover:scale-[1.02]"
				class:ring-2={selectionMode && selected.has(file.id)}
				class:ring-status-completed={selectionMode && selected.has(file.id)}
				class:ring-offset-2={selectionMode && selected.has(file.id)}
			>
				{#if selectionMode && selected.has(file.id)}
					<div class="pointer-events-none absolute inset-0 z-1 bg-status-completed/15"></div>
				{/if}
				{#if selectionMode}
					<button
						type="button"
						class="absolute top-2 left-2 z-20 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-ink-900/60 shadow-md ring-1 ring-ink-900/40 transition-colors"
						class:bg-status-completed={selected.has(file.id)}
						class:border-status-completed={selected.has(file.id)}
						onclick={(e) => {
							e.stopPropagation();
							onselect?.(file.id);
						}}
						aria-label={selected.has(file.id) ? 'Kiválasztva' : 'Kiválasztás'}
						aria-pressed={selected.has(file.id)}
					>
						{#if selected.has(file.id)}
							<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" class="h-4 w-4"
								><polyline points="20 6 9 17 4 12" /></svg
							>
						{:else}
							<span class="h-2.5 w-2.5 rounded-full bg-white/40"></span>
						{/if}
					</button>
				{/if}
				<button
					type="button"
					class="h-full w-full border-0 bg-transparent p-0"
					onclick={() => (selectionMode ? onselect?.(file.id) : onopen?.(file))}
					aria-label={file.originalName}
				>
					{#if isVideo(file) && !file.previewUrl}
						<div
							class="flex h-full w-full flex-col items-center justify-center gap-1 bg-surface-2 text-text-muted"
						>
							<div
								class="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900/50 backdrop-blur-sm"
							>
								<svg viewBox="0 0 24 24" fill="white" width="16" height="16"
									><polygon points="6,3 20,12 6,21" /></svg
								>
							</div>
							<span class="px-2 text-center text-xs">{file.originalName}</span>
						</div>
					{:else}
						<ImagePreview
							fileId={file.id}
							alt={file.originalName}
							variant={file.mimeType.startsWith('video/') ? 'thumbnail' : 'small'}
							class="h-full w-full"
						/>
						{#if isVideo(file)}
							<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
								<div
									class="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900/50 backdrop-blur-sm"
								>
									<svg viewBox="0 0 24 24" fill="white" width="16" height="16"
										><polygon points="6,3 20,12 6,21" /></svg
									>
								</div>
							</div>
						{/if}
					{/if}
					{#if !selectionMode}
						<div
							class="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink-900/30 opacity-0 transition-opacity group-hover:opacity-100"
						>
							<Maximize2 class="h-5 w-5 text-white" />
						</div>
					{/if}
				</button>

				{#if file.uploaderAvatarUrl || file.uploaderName}
					<div class="pointer-events-none absolute bottom-2 left-2">
						{#if file.uploaderAvatarUrl}
							<img
								src={file.uploaderAvatarUrl}
								alt={file.uploaderName ?? ''}
								class="h-6 w-6 rounded-full border-2 border-white object-cover shadow-sm"
							/>
						{:else}
							<div
								class="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-ink-900/70 text-[10px] font-bold text-white shadow-sm"
							>
								{(file.uploaderName ?? '?')[0].toUpperCase()}
							</div>
						{/if}
					</div>
				{/if}

				{#if showActions && ondelete && !selectionMode}
					<button
						type="button"
						class="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink-900/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-status-cancelled"
						onclick={(e) => {
							e.stopPropagation();
							ondelete(file.id);
						}}
						aria-label="Törlés"
					>
						<Trash2 class="h-3.5 w-3.5" />
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}
