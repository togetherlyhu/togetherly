<script lang="ts">
	export interface MediaItem {
	id: string;
	originalName: string;
	mimeType: string;
	previewUrl?: string | null;
}
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import { Maximize2, Trash2, Download } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	let {
		files = [],
		ondelete = undefined,
		onopen = undefined,
		showActions = true
	}: {
		files: MediaItem[];
		ondelete?: (fileId: string) => void;
		onopen?: (file: MediaItem) => void;
		showActions?: boolean;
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
			<div class="group relative aspect-square overflow-hidden rounded-xl bg-surface-2 transition-transform duration-200 hover:scale-[1.02]">
				<button
					type="button"
					class="h-full w-full border-0 bg-transparent p-0"
					onclick={() => onopen?.(file)}
					aria-label={file.originalName}
				>
					<ImagePreview
						fileId={file.id}
						alt={file.originalName}
						variant="small"
						class="h-full w-full"
					/>
					{#if isVideo(file)}
						<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
							<div class="flex h-10 w-10 items-center justify-center rounded-full bg-ink-900/50 backdrop-blur-sm">
								<svg viewBox="0 0 24 24" fill="white" width="16" height="16"><polygon points="6,3 20,12 6,21" /></svg>
							</div>
						</div>
					{/if}
					<div class="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink-900/30 opacity-0 transition-opacity group-hover:opacity-100">
						<Maximize2 class="h-5 w-5 text-white" />
					</div>
				</button>

				{#if showActions && ondelete}
					<button
						type="button"
						class="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink-900/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-status-cancelled"
						onclick={(e) => { e.stopPropagation(); ondelete(file.id); }}
						aria-label="Törlés"
					>
						<Trash2 class="h-3.5 w-3.5" />
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}