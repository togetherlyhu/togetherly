<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import { ArrowLeft, ChevronLeft, ChevronRight, Image as ImageIcon, Video, Layers, Download, Trash2 } from 'lucide-svelte';
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { popIn } from '$lib/motion/transitions';

	let { data }: { data: PageData } = $props();

	let lightboxFileId = $state<string | null>(null);
	let lightboxName = $state('');
	let lightboxUrl = $state('');
	let lightboxMimeType = $state('');
	let lightboxLoading = $state(false);
	let lightboxIndex = $state(0);

	function formatBytes(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function isImage(mimeType: string): boolean {
		return mimeType.startsWith('image/');
	}

	function isVideo(mimeType: string): boolean {
		return mimeType.startsWith('video/');
	}

	function updateFilter(f: string) {
		const url = new URL($page.url);
		url.searchParams.set('filter', f);
		url.searchParams.delete('page');
		goto(url.toString());
	}

	function goToPage(p: number) {
		const url = new URL($page.url);
		url.searchParams.set('page', String(p));
		goto(url.toString());
	}

	function getPageNumbers(): (number | '...')[] {
		const total = data.totalPages;
		const current = data.currentPage;
		if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
		const pages: (number | '...')[] = [1];
		if (current > 3) pages.push('...');
		for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
			pages.push(i);
		}
		if (current < total - 2) pages.push('...');
		pages.push(total);
		return pages;
	}

	async function downloadFile(fileId: string) {
		try {
			const res = await fetch(`/api/files/${fileId}/url?variant=original&download`);
			if (!res.ok) return;
			const data = await res.json();
			if (!data.url) return;
			const a = document.createElement('a');
			a.href = data.url;
			a.target = '_blank';
			document.body.appendChild(a);
			a.click();
			a.remove();
		} catch {}
	}

	async function deleteFile(fileId: string) {
		if (!confirm('Biztosan törölni szeretnéd ezt a fájlt?')) return;
		const res = await fetch(`/api/files/${fileId}`, { method: 'DELETE' });
		if (res.ok) {
			goto($page.url.toString(), { invalidateAll: true });
		}
	}

	async function openLightbox(index: number) {
		const file = data.files[index];
		if (!file) return;
		lightboxIndex = index;
		lightboxFileId = file.id;
		lightboxName = file.originalName;
		lightboxMimeType = file.mimeType;
		lightboxUrl = '';
		lightboxLoading = true;

		if (file.mimeType.startsWith('video/')) {
			try {
				const res = await fetch(`/api/files/${file.id}/url?variant=transcoded`);
				if (res.ok) {
					const d = await res.json();
					lightboxUrl = d.url;
				} else {
					const res2 = await fetch(`/api/files/${file.id}/url?variant=original`);
					if (res2.ok) {
						const d = await res2.json();
						lightboxUrl = d.url;
					}
				}
			} catch {
				lightboxUrl = '';
			}
		} else {
			lightboxUrl = file.previewUrl || '';
		}
		lightboxLoading = false;
	}

	function lightboxPrev() {
		if (lightboxIndex > 0) openLightbox(lightboxIndex - 1);
	}

	function lightboxNext() {
		if (lightboxIndex < data.files.length - 1) openLightbox(lightboxIndex + 1);
	}

	function closeLightbox() {
		lightboxFileId = null;
		lightboxName = '';
		lightboxUrl = '';
		lightboxMimeType = '';
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!lightboxFileId) return;
		if (e.key === 'ArrowLeft') lightboxPrev();
		else if (e.key === 'ArrowRight') lightboxNext();
		else if (e.key === 'Escape') closeLightbox();
	}

	onMount(() => {
		document.addEventListener('keydown', handleKeydown);
		return () => document.removeEventListener('keydown', handleKeydown);
	});
</script>

<svelte:head>
	<title>Fájl galéria — Togetherly</title>
</svelte:head>

<div class="page">
	<div class="container">
		<PageHeader
			title="Galéria"
			subtitle={`${data.total} fájl`}
			backHref="/dashboard"
		/>

		<div class="filter-bar">
			<button
				class="filter-btn"
				class:active={data.filter === 'all'}
				onclick={() => updateFilter('all')}
			>
				<Layers class="h-4 w-4" />
				<span>Összes</span>
			</button>
			<button
				class="filter-btn"
				class:active={data.filter === 'images'}
				onclick={() => updateFilter('images')}
			>
				<ImageIcon class="h-4 w-4" />
				<span>Képek</span>
			</button>
			<button
				class="filter-btn"
				class:active={data.filter === 'videos'}
				onclick={() => updateFilter('videos')}
			>
				<Video class="h-4 w-4" />
				<span>Videók</span>
			</button>
		</div>

		{#if data.files.length === 0}
			<EmptyState
				icon={ImageIcon}
				title="Még nincsenek fájlok"
				description="Használd a + gombot a feltöltéshez."
			/>
		{:else}
			<div class="gallery-grid">
				{#each data.files as file, i (file.id)}
				<div
					class="gallery-item"
					class:video={isVideo(file.mimeType)}
					onclick={() => openLightbox(i)}
					onkeydown={(e) => e.key === 'Enter' && openLightbox(i)}
					role="button"
					tabindex="0"
				>
					{#if file.previewUrl}
						<img
							src={file.previewUrl}
							alt={file.originalName}
							class="gallery-image"
							loading="lazy"
							decoding="async"
						/>
					{:else}
						<div class="video-thumb">
							<Video class="h-8 w-8" />
							<span class="video-ext">.{file.originalName.split('.').pop()}</span>
						</div>
					{/if}
					{#if isVideo(file.mimeType)}
						<div class="play-icon">
							<div class="play-icon-bg">
								<svg viewBox="0 0 24 24" fill="white" width="20" height="20"><polygon points="6,3 20,12 6,21" /></svg>
							</div>
						</div>
					{/if}
						<div class="gallery-overlay">
							<span class="file-name">{file.originalName}</span>
							<span class="file-size">{formatBytes(file.fileSize)}</span>
						</div>
						<div class="gallery-actions">
							<button
								type="button"
								class="action-btn"
								onclick={(e) => { e.stopPropagation(); downloadFile(file.id); }}
								title="Letöltés"
							>
								<Download class="h-3.5 w-3.5" />
							</button>
							<button
								type="button"
								class="action-btn danger"
								onclick={(e) => { e.stopPropagation(); deleteFile(file.id); }}
								title="Törlés"
							>
								<Trash2 class="h-3.5 w-3.5" />
							</button>
						</div>
					</div>
				{/each}
			</div>

		{#if data.totalPages > 1}
			<div class="pagination">
				<button
					class="page-btn"
					disabled={data.currentPage <= 1}
					onclick={() => goToPage(data.currentPage - 1)}
				>
					<ChevronLeft class="h-4 w-4" />
				</button>
				{#each getPageNumbers() as pg}
					{#if pg === '...'}
						<span class="page-dots">...</span>
					{:else}
						<button
							class="page-num"
							class:active={pg === data.currentPage}
							onclick={() => goToPage(pg)}
						>
							{pg}
						</button>
					{/if}
				{/each}
				<button
					class="page-btn"
					disabled={data.currentPage >= data.totalPages}
					onclick={() => goToPage(data.currentPage + 1)}
				>
					<ChevronRight class="h-4 w-4" />
				</button>
			</div>
		{/if}
		{/if}
	</div>
</div>

{#if lightboxFileId}
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="lightbox-overlay"
		onclick={closeLightbox}
		onkeydown={(e) => e.key === 'Escape' && closeLightbox()}
		role="button"
		tabindex="-1"
		transition:fade={{ duration: 200 }}
	>
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div class="lightbox-content" onclick={(e) => e.stopPropagation()} transition:popIn>
			{#if lightboxLoading}
				<div class="lightbox-loading">Betöltés...</div>
			{:else if lightboxMimeType.startsWith('video/') && lightboxUrl}
				<video
					class="lightbox-video"
					controls
					autoplay
					preload="metadata"
					src={lightboxUrl}
				>
					<track kind="captions" />
				</video>
			{:else if lightboxUrl}
				<img
					src={lightboxUrl}
					alt={lightboxName}
					class="lightbox-image"
				/>
			{/if}
			<div class="lightbox-info">
				<span class="lightbox-counter">{lightboxIndex + 1} / {data.files.length}</span>
				<span class="lightbox-name">{lightboxName}</span>
				<div class="lightbox-actions">
					{#if lightboxIndex > 0}
						<button
							type="button"
							class="lightbox-action"
							onclick={lightboxPrev}
						>
							<ChevronLeft class="h-4 w-4" />
						</button>
					{:else}
						<span class="lightbox-action-spacer"></span>
					{/if}
					<button
						type="button"
						class="lightbox-action"
						onclick={() => downloadFile(lightboxFileId!)}
					>
						<Download class="h-4 w-4" />
						Letöltés
					</button>
					{#if lightboxIndex < data.files.length - 1}
						<button
							type="button"
							class="lightbox-action"
							onclick={lightboxNext}
						>
							<ChevronRight class="h-4 w-4" />
						</button>
					{:else}
						<span class="lightbox-action-spacer"></span>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 2rem 1rem 5rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 800px;
		margin: 0 auto;
	}

	.header {
		margin-bottom: 1.5rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 0.9rem;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--text-primary);
	}

	.title-section {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0 0 0.25rem;
	}

	.subtitle {
		font-size: 0.9rem;
		color: var(--text-secondary);
		margin: 0;
	}

	.filter-bar {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
		justify-content: center;
	}

	.filter-btn {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border-radius: 2rem;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.8rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.filter-btn:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	.filter-btn.active {
		background: var(--accent);
		color: white;
		border-color: var(--accent);
	}

	.gallery-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 0.5rem;
	}

	.gallery-item {
		position: relative;
		aspect-ratio: 1;
		border-radius: 0.75rem;
		overflow: hidden;
		cursor: pointer;
		background: var(--bg-secondary, #f1f5f9);
		transition: transform 0.2s;
	}

	.gallery-item:hover {
		transform: scale(1.02);
	}

	.gallery-item:hover .gallery-overlay {
		opacity: 1;
	}

	.gallery-item:hover .gallery-actions {
		opacity: 1;
	}

	.gallery-image {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.video-thumb {
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		color: var(--text-muted, #94a3b8);
	}

	.video-ext {
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
	}

	.play-icon {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}

	.play-icon-bg {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		backdrop-filter: blur(4px);
	}

	.gallery-overlay {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		padding: 2rem 0.5rem 0.5rem;
		background: linear-gradient(transparent, rgba(0,0,0,0.6));
		color: white;
		opacity: 0;
		transition: opacity 0.2s;
	}

	.file-name {
		display: block;
		font-size: 0.7rem;
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file-size {
		font-size: 0.6rem;
		opacity: 0.8;
	}

	.gallery-actions {
		position: absolute;
		top: 0.375rem;
		right: 0.375rem;
		display: flex;
		gap: 0.25rem;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		border: none;
		background: rgba(255,255,255,0.9);
		color: var(--text-secondary);
		cursor: pointer;
		transition: all 0.15s;
		backdrop-filter: blur(4px);
	}

	.action-btn:hover {
		background: white;
		transform: scale(1.1);
	}

	.action-btn.danger:hover {
		color: #ef4444;
		background: rgba(254, 226, 226, 0.95);
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: 3rem 1rem;
		text-align: center;
		color: var(--text-muted);
	}

	.empty-hint {
		font-size: 0.8rem;
		color: var(--text-muted);
	}

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		margin-top: 1.5rem;
	}

	.page-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 0.5rem;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text-primary);
		cursor: pointer;
		transition: all 0.2s;
	}

	.page-btn:hover:not(:disabled) {
		border-color: var(--accent);
		color: var(--accent);
	}

	.page-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.page-num {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 2rem;
		height: 2rem;
		padding: 0 0.375rem;
		border-radius: 0.5rem;
		border: 1px solid transparent;
		background: transparent;
		color: var(--text-secondary);
		font-size: 0.8rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.page-num:hover {
		color: var(--accent);
		background: var(--surface);
	}

	.page-num.active {
		background: var(--accent);
		color: white;
		border-color: var(--accent);
	}

	.page-dots {
		font-size: 0.8rem;
		color: var(--text-muted);
		padding: 0 0.25rem;
	}

	/* Lightbox */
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

	.lightbox-content {
		position: relative;
		max-width: 90vw;
		max-height: 90vh;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
	}

	.lightbox-image {
		max-width: 100%;
		max-height: 70vh;
		border-radius: 0.5rem;
		background: transparent;
	}

	.lightbox-video {
		max-width: 100%;
		max-height: 70vh;
		border-radius: 0.5rem;
		background: black;
	}

	.lightbox-loading {
		color: rgba(255, 255, 255, 0.7);
		font-size: 0.9rem;
		padding: 2rem;
	}

	.lightbox-info {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
		color: white;
		width: 100%;
	}

	.lightbox-counter {
		font-size: 0.75rem;
		opacity: 0.6;
	}

	.lightbox-name {
		font-size: 0.85rem;
		font-weight: 500;
	}

	.lightbox-actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}

	.lightbox-action-spacer {
		flex: 1;
	}

	.lightbox-action {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border-radius: 0.5rem;
		border: none;
		background: rgba(255,255,255,0.15);
		color: white;
		text-decoration: none;
		font-size: 0.8rem;
		cursor: pointer;
		transition: background 0.15s;
	}

	.lightbox-action:hover {
		background: rgba(255,255,255,0.25);
	}
</style>
