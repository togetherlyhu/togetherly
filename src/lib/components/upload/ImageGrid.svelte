<script lang="ts">
	import type { FileRecord } from '$lib/server/db/schema';
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import { Trash2, Download, Maximize2 } from 'lucide-svelte';

	let {
		files = [],
		ondelete = undefined,
		onrestore = undefined,
		showActions = true,
		trashMode = false
	}: {
		files: FileRecord[];
		ondelete?: (fileId: string) => void;
		onrestore?: (fileId: string) => void;
		showActions?: boolean;
		trashMode?: boolean;
	} = $props();

	let lightboxFile = $state<FileRecord | null>(null);

	function getDisplayUrl(file: FileRecord): string {
		if (file.processedKeys && typeof file.processedKeys === 'object') {
			const keys = file.processedKeys as Record<string, string>;
			if (keys.medium) return `/api/files/${file.id}/url?variant=medium`;
			if (keys.small) return `/api/files/${file.id}/url?variant=small`;
		}
		return `/api/files/${file.id}/url?variant=original`;
	}

	function openLightbox(file: FileRecord) {
		lightboxFile = file;
	}

	function closeLightbox() {
		lightboxFile = null;
	}
</script>

{#if files.length === 0}
	<div class="empty-state">
		<p class="text-sm text-ink-400">Nincsenek még fájlok</p>
	</div>
{:else}
	<div class="grid">
		{#each files as file (file.id)}
			<div class="grid-item group">
				<button
					type="button"
					class="image-btn"
					onclick={() => openLightbox(file)}
				>
					<ImagePreview
						fileId={file.id}
						alt={file.originalName}
						variant="small"
						class="h-full w-full"
					/>
					<div class="overlay">
						<Maximize2 class="h-4 w-4 text-white" />
					</div>
				</button>

				{#if showActions}
					<div class="actions">
						{#if trashMode && onrestore}
							<button
								type="button"
								class="action-btn"
								onclick={() => onrestore(file.id)}
								title="Visszaállítás"
							>
								<Download class="h-3.5 w-3.5" />
							</button>
						{:else if ondelete}
							<button
								type="button"
								class="action-btn delete"
								onclick={() => ondelete(file.id)}
								title="Törlés"
							>
								<Trash2 class="h-3.5 w-3.5" />
							</button>
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</div>
{/if}

{#if lightboxFile}
	<button
		type="button"
		class="lightbox-overlay"
		onclick={closeLightbox}
		onkeydown={(e) => e.key === 'Escape' && closeLightbox()}
	>
		<ImagePreview
			fileId={lightboxFile.id}
			alt={lightboxFile.originalName}
			variant="original"
			class="lightbox-image"
			showLoader={true}
		/>
	</button>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		gap: 0.5rem;
	}

	.grid-item {
		position: relative;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 0.75rem;
		background: var(--color-mist-100);
	}

	.image-btn {
		display: block;
		width: 100%;
		height: 100%;
		border: none;
		background: none;
		padding: 0;
		cursor: pointer;
		overflow: hidden;
	}

	.overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.3);
		opacity: 0;
		transition: opacity 0.2s;
	}

	.image-btn:hover .overlay {
		opacity: 1;
	}

	.actions {
		position: absolute;
		top: 0.375rem;
		right: 0.375rem;
		display: flex;
		gap: 0.25rem;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.grid-item:hover .actions {
		opacity: 1;
	}

	.action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		border: none;
		background: rgba(255, 255, 255, 0.9);
		color: var(--color-ink-600);
		cursor: pointer;
		transition: all 0.15s;
		backdrop-filter: blur(4px);
	}

	.action-btn:hover {
		background: white;
		transform: scale(1.1);
	}

	.action-btn.delete:hover {
		color: #ef4444;
		background: rgba(254, 226, 226, 0.95);
	}

	.empty-state {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 2rem;
		text-align: center;
	}

	.lightbox-overlay {
		position: fixed;
		inset: 0;
		z-index: 200;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.85);
		border: none;
		cursor: zoom-out;
		padding: 2rem;
	}

	.lightbox-overlay :global(.image-preview) {
		max-width: 100%;
		max-height: 100%;
		border-radius: 0.5rem;
		background: transparent;
	}

	.lightbox-overlay :global(.preview-image) {
		object-fit: contain;
	}
</style>
