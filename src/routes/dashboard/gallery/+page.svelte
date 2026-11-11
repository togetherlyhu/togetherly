<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import SkeletonCard from '$lib/components/ui/SkeletonCard.svelte';
	import Lightbox from '$lib/components/ui/Lightbox.svelte';
	import MediaGrid from '$lib/components/upload/MediaGrid.svelte';
	import {
		Layers,
		Image as ImageIcon,
		Video,
		Download,
		Trash2,
		ChevronLeft,
		ChevronRight,
		Upload
	} from 'lucide-svelte';
	import type { PageData } from './$types';
	import { onMount } from 'svelte';
	import { addToQueue } from '$lib/client/upload';

	let { data }: { data: PageData } = $props();

	let lightboxOpen = $state(false);
	let isDragging = $state(false);
	let fileInput: HTMLInputElement;

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		if (!input.files?.length) return;
		for (const f of Array.from(input.files)) {
			addToQueue(f, 'generic');
		}
		input.value = '';
	}
	let dragCounter = $state(0);

	function handleDragEnter(e: DragEvent) {
		e.preventDefault();
		dragCounter++;
		if (e.dataTransfer?.types.includes('Files')) isDragging = true;
	}
	function handleDragLeave(e: DragEvent) {
		e.preventDefault();
		dragCounter--;
		if (dragCounter === 0) isDragging = false;
	}
	function handleDragOver(e: DragEvent) {
		e.preventDefault();
	}
	async function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
		dragCounter = 0;
		if (!e.dataTransfer?.files.length) return;
		const files = Array.from(e.dataTransfer.files).filter(
			(f) => f.type.startsWith('image/') || f.type.startsWith('video/')
		);
		if (files.length === 0) return;
		for (const f of files) addToQueue(f, 'generic');
	}
	let lightboxIndex = $state(0);
	let selectionMode = $state(false);
	let selected = $state<Set<string>>(new Set());

	function toggleSelect(id: string) {
		const next = new Set(selected);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		selected = next;
	}

	function selectAll() {
		selected = new Set(data.files.map((f) => f.id));
	}

	function clearSelection() {
		selected = new Set();
		selectionMode = false;
	}

	async function bulkDelete() {
		if (selected.size === 0) return;
		if (!confirm(`Biztosan törlöd a ${selected.size} kiválasztott fájlt?`)) return;
		for (const id of selected) {
			await fetch(`/api/files/${id}`, { method: 'DELETE' });
		}
		clearSelection();
		goto($page.url.toString(), { invalidateAll: true });
	}

	const lightboxItems = $derived(
		data.files.map((f) => ({
			id: f.id,
			url: f.mimeType === 'image/gif'
				? (f.originalUrl || `/api/files/${f.id}/url?variant=original`)
				: f.largeUrl || f.previewUrl || `/api/files/${f.id}/url?variant=original`,
			name: f.originalName,
			mimeType: f.mimeType
		}))
	);

	const groupedFiles = $derived.by(() => {
		const groups: { date: string; files: typeof data.files }[] = [];
		const map = new Map<string, typeof data.files>();
		for (const f of data.files) {
			const d = new Date(f.createdAt).toLocaleDateString('hu-HU', {
				year: 'numeric',
				month: 'long',
				day: 'numeric'
			});
			if (!map.has(d)) {
				map.set(d, []);
				groups.push({ date: d, files: map.get(d)! });
			}
			map.get(d)!.push(f);
		}
		return groups;
	});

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

<div
	class="page"
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	ondragover={handleDragOver}
	ondrop={handleDrop}
	role="region"
	aria-label="Galéria feltöltési terület"
>
	{#if isDragging}
		<div
			class="pointer-events-none fixed inset-0 z-modal flex items-center justify-center bg-status-planned/10 backdrop-blur-sm"
		>
			<div
				class="rounded-2xl border-2 border-dashed border-status-planned bg-surface-1/90 px-8 py-6 text-center"
			>
				<p class="text-lg font-medium text-status-planned">Húzd ide a fájlokat</p>
				<p class="mt-1 text-sm text-text-muted">Képek és videók</p>
			</div>
		</div>
	{/if}
	<div class="container">
		<Breadcrumb items={[{ label: 'Kezelőpult', href: '/dashboard' }, { label: 'Galéria' }]} />
		<PageHeader title="Galéria" subtitle={`${data.total} fájl`} backHref="/dashboard">
			{#snippet actions()}
				<input
					bind:this={fileInput}
					type="file"
					multiple
					accept="image/*,video/*"
					class="hidden"
					onchange={handleFileSelect}
				/>
				<button
					type="button"
					class="inline-flex items-center gap-2 rounded-xl bg-status-planned px-4 py-2 text-sm font-medium text-white shadow-glow transition-colors hover:bg-status-idea"
					onclick={() => fileInput?.click()}
				>
					<Upload class="h-4 w-4" />
					Feltöltés
				</button>
			{/snippet}
		</PageHeader>

		<div class="storage-bar">
			<div class="storage-label">
				<span>Tárhely használat</span>
				<span>{data.storage.usedFormatted} / {data.storage.maxFormatted}</span>
			</div>
			<div class="storage-track">
				<div class="storage-fill" style="width: {Math.min(100, data.storage.percent)}%"></div>
			</div>
		</div>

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
			<button
				class="filter-btn select-btn"
				class:active={selectionMode}
				onclick={() => (selectionMode = !selectionMode)}
				aria-pressed={selectionMode}
			>
				<span>Kiválasztás</span>
			</button>
		</div>

		{#if selectionMode}
			<div
				class="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-border-subtle bg-surface-1 p-3 shadow-sm"
			>
				<span
					class="inline-flex items-center gap-2 rounded-full bg-status-completed-muted px-3 py-1.5 text-sm font-medium text-status-completed"
				>
					<span
						class="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-status-completed px-1.5 text-xs font-bold text-white"
						>{selected.size}</span
					>
					kiválasztva
				</span>
				<button
					class="rounded-lg px-3 py-2 text-sm font-medium text-status-completed transition-colors hover:bg-status-completed-muted"
					onclick={selectAll}>Összes kijelölése</button
				>
				<button
					class="rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
					onclick={clearSelection}>Kilépés</button
				>
				{#if selected.size > 0}
					<button
						class="ml-auto inline-flex items-center gap-2 rounded-lg bg-status-cancelled-muted px-3 py-2 text-sm font-semibold text-status-cancelled transition-colors hover:brightness-95"
						onclick={bulkDelete}
					>
						<Trash2 class="h-4 w-4" />
						Kijelöltek törlése
					</button>
				{/if}
			</div>
		{/if}

		{#if data.files.length === 0}
			<EmptyState
				icon={ImageIcon}
				title="Még nincsenek fájlok"
				description="Használd a + gombot a feltöltéshez."
			/>
		{:else}
			<div class="space-y-6">
				{#each groupedFiles as group (group.date)}
					<section>
						<h3 class="mb-3 font-serif text-lg text-text-primary">{group.date}</h3>
						<MediaGrid
							files={group.files}
							onopen={openLightbox}
							ondelete={deleteFile}
							{selectionMode}
							{selected}
							onselect={toggleSelect}
						/>
					</section>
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

<Lightbox
	items={lightboxItems}
	bind:index={lightboxIndex}
	open={lightboxOpen}
	onClose={() => (lightboxOpen = false)}
	ondownload={handleDownloadCurrent}
/>

<style>
	.storage-bar {
		margin-bottom: 1.5rem;
	}

	.storage-label {
		display: flex;
		justify-content: space-between;
		font-size: 0.8rem;
		color: var(--text-secondary);
		margin-bottom: 0.4rem;
	}

	.storage-track {
		height: 0.5rem;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}

	.storage-fill {
		height: 100%;
		background: linear-gradient(90deg, #e8749e, #b76e79);
		border-radius: 999px;
		transition: width 0.3s ease;
	}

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

	.filter-btn.select-btn {
		border-color: var(--status-completed);
		background: var(--status-completed-muted);
		color: var(--status-completed);
	}

	.filter-btn.select-btn:hover,
	.filter-btn.select-btn.active {
		border-color: var(--status-completed);
		background: var(--status-completed);
		color: white;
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
