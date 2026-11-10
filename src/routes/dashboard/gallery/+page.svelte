<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import SkeletonCard from '$lib/components/ui/SkeletonCard.svelte';
	import Lightbox from '$lib/components/ui/Lightbox.svelte';
	import MediaGrid from '$lib/components/upload/MediaGrid.svelte';
	import { Layers, Image as ImageIcon, Video, Download, Trash2, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import type { PageData } from './$types';
	import { onMount } from 'svelte';

	let { data }: { data: PageData } = $props();

	let lightboxOpen = $state(false);
	let lightboxIndex = $state(0);

	const lightboxItems = $derived(
		data.files.map((f) => ({
			id: f.id,
			url: f.previewUrl || `/api/files/${f.id}/url?variant=original`,
			name: f.originalName,
			mimeType: f.mimeType
		}))
	);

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
			const d = await res.json();
			if (!d.url) return;
			const a = document.createElement('a');
			a.href = d.url;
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

	function openLightbox(file: { id: string }) {
		const idx = data.files.findIndex((f) => f.id === file.id);
		if (idx >= 0) {
			lightboxIndex = idx;
			lightboxOpen = true;
		}
	}

	function handleDownloadCurrent() {
		const item = lightboxItems[lightboxIndex];
		if (item) downloadFile(item.id);
	}

	onMount(() => {
		// keyboard handled by Lightbox component
	});
</script>

<svelte:head>
	<title>Fájl galéria — Togetherly</title>
</svelte:head>

<div class="page">
	<div class="container">
		<Breadcrumb
			items={[
				{ label: 'Kezelőpult', href: '/dashboard' },
				{ label: 'Galéria' }
			]}
		/>
		<PageHeader title="Galéria" subtitle={`${data.total} fájl`} backHref="/dashboard" />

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
			<MediaGrid
				files={data.files}
				onopen={openLightbox}
				ondelete={deleteFile}
			/>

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

<Lightbox
	items={lightboxItems}
	bind:index={lightboxIndex}
	open={lightboxOpen}
	onClose={() => (lightboxOpen = false)}
	ondownload={handleDownloadCurrent}
/>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 4rem 1rem 6rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 900px;
		margin: 0 auto;
	}

	.filter-bar {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
		justify-content: center;
		flex-wrap: wrap;
	}

	.filter-btn {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border-radius: 2rem;
		border: 1px solid var(--border-subtle);
		background: var(--surface-1);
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
		border: 1px solid var(--border-subtle);
		background: var(--surface-1);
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
		background: var(--surface-1);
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
</style>