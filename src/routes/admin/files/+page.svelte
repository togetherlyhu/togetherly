<script lang="ts">
	import { page } from '$app/stores';
	import { goto, invalidateAll, beforeNavigate } from '$app/navigation';
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import Drawer from '$lib/components/ui/Drawer.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import { sseClient } from '$lib/client/sse';
	import { onMount, tick } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';
	import {
		RefreshCw,
		Trash2,
		HardDrive,
		Image,
		Video,
		FileText,
		Loader2,
		FolderOpen,
		XCircle,
		Download
	} from 'lucide-svelte';

	let { data, form }: { data: import('./$types').PageData; form: import('./$types').ActionData } =
		$props();

	let refreshing = $state(false);
	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.q ?? '');
	let drawerOpen = $state(false);
	let selectedFile = $state<(typeof data.files)[0] | null>(null);
	let previewUrl = $state<string | null>(null);
	let previewLoading = $state(false);
	let previewError = $state<string | null>(null);
	let openDownloadMenuId = $state<string | null>(null);
	let menuPosition = $state<{ top: number; left: number } | null>(null);
	let downloadError = $state<string | null>(null);
	let pendingDeletion = $state<{
		fileId: string;
		fileName: string;
		permanent: boolean;
	} | null>(null);
	let pendingBulkAction = $state<'failedUploadsToTrash' | 'clearTrash' | null>(null);
	let bulkActionResult = $state<{
		action: 'failedUploadsToTrash' | 'trashCleared';
		affected: number;
		failed: number;
	} | null>(null);

	let navigating = $state(false);

	$effect(() => {
		if (form?.success) {
			invalidateAll().catch(() => {});
			drawerOpen = false;
			selectedFile = null;
			pendingDeletion = null;
			pendingBulkAction = null;
			if (
				(form.bulkAction === 'failedUploadsToTrash' || form.bulkAction === 'trashCleared') &&
				typeof form.affected === 'number' &&
				typeof form.failed === 'number'
			) {
				bulkActionResult = {
					action: form.bulkAction,
					affected: form.affected,
					failed: form.failed
				};
			}
		}
	});

	beforeNavigate(() => {
		navigating = true;
	});

	onMount(() => {
		const unsub = sseClient.on('log', () => {
			if (!navigating) invalidateAll().catch(() => {});
		});
		return () => unsub();
	});

	function formatBytes(bytes: number): string {
		if (bytes === 0) return '0 B';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
		return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
	}

	function formatStoragePercent(used: number, maxBytes: number): string {
		return `${Math.round((used / maxBytes) * 100)}%`;
	}

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		refreshing = false;
	}

	function handleSearch() {
		const url = new URL($page.url);
		const value = searchValue.trim();
		if (value) {
			url.searchParams.set('q', value);
		} else {
			url.searchParams.delete('q');
		}
		url.searchParams.delete('search');
		url.searchParams.delete('couple');
		url.searchParams.delete('cursor');
		goto(url.toString(), { replaceState: true, keepFocus: true, noScroll: true });
	}

	function updateFilter(key: string, value: string | null) {
		const url = new URL($page.url);
		if (value) {
			url.searchParams.set(key, value);
		} else {
			url.searchParams.delete(key);
		}
		url.searchParams.delete('cursor');
		goto(url.toString(), { replaceState: true, keepFocus: true, noScroll: true });
	}

	function loadMore() {
		if (!data.nextCursor) return;
		const url = new URL($page.url);
		url.searchParams.set('cursor', data.nextCursor);
		goto(url.toString(), { replaceState: true, keepFocus: true, noScroll: true });
	}

	type DownloadableFile = {
		id: string;
		originalName?: string | null;
		mimeType?: string | null;
		processedKeys?: unknown;
	};

	function thumbnailCacheKey(file: (typeof data.files)[number]): string {
		const processed = file.processedKeys;
		if (processed && typeof processed === 'object' && !Array.isArray(processed)) {
			const keys = processed as Record<string, unknown>;
			return String(keys.thumbnail ?? keys.thumb ?? file.createdAt ?? '');
		}
		return String(file.createdAt ?? '');
	}

	function variantLabel(key: string): string {
		const labels: Record<string, string> = {
			original: 'Eredeti',
			thumb: 'Thumbnail (thumb)',
			thumbnail: 'Thumbnail',
			small: 'Small',
			medium: 'Medium',
			large: 'Large',
			blur: 'Blur',
			transcoded: 'Transcoded (MP4)'
		};
		return labels[key] ?? key;
	}

	function downloadOptions(file: DownloadableFile): Array<{ key: string; label: string; variant?: string }> {
		const options: Array<{ key: string; label: string; variant?: string }> = [
			{ key: 'original', label: 'Eredeti fájl' }
		];
		const processed = file.processedKeys && typeof file.processedKeys === 'object'
			? (file.processedKeys as Record<string, unknown>)
			: null;
		if (processed) {
			for (const [key, value] of Object.entries(processed)) {
				if (typeof value === 'string' && value) {
					options.push({ key, label: variantLabel(key), variant: key });
				}
			}
		}
		const seen = new Set<string>();
		return options.filter((o) => (seen.has(o.key) ? false : (seen.add(o.key), true)));
	}

	function downloadMenuDomId(fileId: string): string {
		return `download-menu-${fileId.replace(/^drawer:/, 'drawer-')}`;
	}

	async function fetchFileUrl(fileId: string, opts?: { download?: boolean; variant?: string }): Promise<string> {
		const params = new URLSearchParams();
		if (opts?.download) params.set('download', '1');
		if (opts?.variant) params.set('variant', opts.variant);
		const qs = params.toString();
		const response = await fetch(`/api/admin/files/${fileId}/url${qs ? `?${qs}` : ''}`);
		if (!response.ok) {
			const payload = (await response.json().catch(() => null)) as { error?: string } | null;
			throw new Error(payload?.error ?? 'Nem sikerült lekérni a letöltési linket.');
		}
		const payload = (await response.json()) as { url?: string };
		if (!payload.url) {
			throw new Error('Hiányzó URL.');
		}
		return payload.url;
	}

	async function downloadVariant(file: DownloadableFile, variant?: string, event?: MouseEvent) {
		event?.stopPropagation();
		openDownloadMenuId = null;
		downloadError = null;
		try {
			const url = await fetchFileUrl(file.id, { download: true, variant });
			const a = document.createElement('a');
			a.href = url;
			a.download = '';
			a.rel = 'noopener';
			document.body.appendChild(a);
			a.click();
			a.remove();
		} catch (error) {
			downloadError = error instanceof Error ? error.message : 'Nem sikerült letölteni a fájlt.';
		}
	}

	function downloadAllVersions(file: DownloadableFile, event?: MouseEvent) {
		event?.stopPropagation();
		openDownloadMenuId = null;
		downloadError = null;
		const a = document.createElement('a');
		a.href = `/api/admin/files/${encodeURIComponent(file.id)}/download-all`;
		a.rel = 'noopener';
		document.body.appendChild(a);
		a.click();
		a.remove();
	}

	async function toggleDownloadMenu(fileId: string, event?: MouseEvent) {
		event?.stopPropagation();
		downloadError = null;
		const trigger = event?.currentTarget;
		if (openDownloadMenuId === fileId) {
			openDownloadMenuId = null;
			return;
		}
		openDownloadMenuId = fileId;
		await tick();
		const menu = document.getElementById(downloadMenuDomId(fileId));
		if (!(trigger instanceof HTMLElement) || !menu) return;

		const triggerRect = trigger.getBoundingClientRect();
		const menuRect = menu.getBoundingClientRect();
		const top =
			triggerRect.bottom + menuRect.height + 8 <= window.innerHeight
				? triggerRect.bottom + 8
				: Math.max(8, triggerRect.top - menuRect.height - 8);
		const left = Math.max(
			8,
			Math.min(triggerRect.right - menuRect.width, window.innerWidth - menuRect.width - 8)
		);
		menuPosition = { top, left };
		menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
	}

	function handleDownloadWindowClick(event: MouseEvent) {
		if (
			openDownloadMenuId &&
			event.target instanceof Element &&
			!event.target.closest('.download-menu-wrap')
		) {
			openDownloadMenuId = null;
		}
	}

	function handleDownloadKeydown(event: KeyboardEvent) {
		if (!openDownloadMenuId) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			openDownloadMenuId = null;
			return;
		}

		if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
		const menu = document.getElementById(downloadMenuDomId(openDownloadMenuId));
		const items = [...(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
		if (!items.length || !items.includes(document.activeElement as HTMLButtonElement)) return;

		event.preventDefault();
		const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
		const nextIndex =
			event.key === 'Home'
				? 0
				: event.key === 'End'
					? items.length - 1
					: (currentIndex + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
		items[nextIndex].focus();
	}

	function closeDrawer() {
		drawerOpen = false;
		selectedFile = null;
		previewUrl = null;
		previewError = null;
		previewLoading = false;
		openDownloadMenuId = null;
		menuPosition = null;
		downloadError = null;
	}

	async function openFile(file: (typeof data.files)[0]) {
		if (navigating) return;
		selectedFile = file;
		drawerOpen = true;
		previewUrl = null;
		previewError = null;
		previewLoading = false;
		openDownloadMenuId = null;

		if (file.uploadStatus !== 'completed' || file.deletedAt) return;

		previewLoading = true;
		try {
			previewUrl = await fetchFileUrl(file.id);
		} catch (error) {
			previewError = error instanceof Error ? error.message : 'Nem sikerült megnyitni a fájlt.';
		} finally {
			previewLoading = false;
		}
	}
	function confirmDelete(file: (typeof data.files)[0], permanent: boolean, event?: MouseEvent) {
		event?.stopPropagation();
		pendingDeletion = {
			fileId: file.id,
			fileName: file.originalName,
			permanent
		};
	}

	function getMimeIcon(mimeType: string) {
		if (mimeType.startsWith('image/')) return Image;
		if (mimeType.startsWith('video/')) return Video;
		return FileText;
	}

	function getStatusVariant(status: string) {
		switch (status) {
			case 'completed':
				return 'success' as const;
			case 'uploading':
				return 'info' as const;
			case 'failed':
				return 'error' as const;
			case 'cancelled':
				return 'warning' as const;
			default:
				return 'info' as const;
		}
	}

	function getProcessingVariant(status: string | null) {
		if (!status) return 'info' as const;
		switch (status) {
			case 'completed':
				return 'success' as const;
			case 'processing':
				return 'info' as const;
			case 'failed':
				return 'error' as const;
			default:
				return 'info' as const;
		}
	}

	function formatTimestamp(timestamp: Date): string {
		return new Date(timestamp).toLocaleDateString('hu-HU', {
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<svelte:window
	onclick={handleDownloadWindowClick}
	onkeydown={handleDownloadKeydown}
	onscroll={() => {
		openDownloadMenuId = null;
	}}
	onresize={() => {
		openDownloadMenuId = null;
	}}
/>

<svelte:head>
	<title>Fájlok kezelése — Togetherly Admin</title>
</svelte:head>

<div class="files-page">
	<header class="page-header">
		<div>
			<h1 class="page-title">Fájlok kezelése</h1>
			<p class="page-subtitle">
				{data.storageStats.activeFiles} aktív fájl, {formatBytes(data.storageStats.totalUsed)} használva
			</p>
		</div>
		<div class="header-actions">
			<AnimatedButton variant="danger" onclick={() => (pendingBulkAction = 'failedUploadsToTrash')}>
				<Trash2 class="h-4 w-4" />
				<span>Hibás feltöltések lomtárba</span>
			</AnimatedButton>
			<AnimatedButton variant="danger" onclick={() => (pendingBulkAction = 'clearTrash')}>
				<Trash2 class="h-4 w-4" />
				<span>Lomtár ürítése</span>
			</AnimatedButton>
			<AnimatedButton variant="secondary" onclick={refresh} disabled={refreshing}>
				<RefreshCw class="h-4 w-4 {refreshing ? 'spin' : ''}" />
				<span>Frissítés</span>
			</AnimatedButton>
		</div>
	</header>

	{#if bulkActionResult}
		<p class="bulk-result" role="status">
			{bulkActionResult.action === 'failedUploadsToTrash'
				? `${bulkActionResult.affected} hibás feltöltés lomtárba helyezve`
				: `${bulkActionResult.affected} fájl véglegesen törölve`}
			{#if bulkActionResult.failed > 0}
				; {bulkActionResult.failed} művelet nem sikerült, ellenőrizd a naplókat.
			{/if}
		</p>
	{/if}
	{#if downloadError}
		<p class="download-error" role="alert">{downloadError}</p>
	{/if}

	<div class="stats-grid">
		<AnimatedCard>
			<div class="stat-card">
				<div class="stat-icon storage">
					<HardDrive class="h-5 w-5" />
				</div>
				<div class="stat-content">
					<span class="stat-value"
						>{formatStoragePercent(data.storageStats.totalUsed, 5 * 1024 * 1024 * 1024)}</span
					>
					<span class="stat-label">Tárhely használat</span>
					<span class="stat-detail">{formatBytes(data.storageStats.totalUsed)} / 5 GB</span>
				</div>
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<div class="stat-card">
				<div class="stat-icon images">
					<Image class="h-5 w-5" />
				</div>
				<div class="stat-content">
					<span class="stat-value">{data.processingStats.completed}</span>
					<span class="stat-label">Feldolgozott</span>
					<span class="stat-detail">Sikeres képek</span>
				</div>
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<div class="stat-card">
				<div class="stat-icon processing">
					<Loader2 class="h-5 w-5" />
				</div>
				<div class="stat-content">
					<span class="stat-value"
						>{data.processingStats.processing + data.processingStats.pending}</span
					>
					<span class="stat-label">Feldolgozás alatt</span>
					<span class="stat-detail"
						>{data.processingStats.processing} aktív, {data.processingStats.pending} várakozik</span
					>
				</div>
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<div class="stat-card">
				<div class="stat-icon errors">
					<XCircle class="h-5 w-5" />
				</div>
				<div class="stat-content">
					<span class="stat-value">{data.processingStats.failed}</span>
					<span class="stat-label">Sikertelen</span>
					<span class="stat-detail">Feldolgozási hibák</span>
				</div>
			</div>
		</AnimatedCard>
	</div>

	<AnimatedCard>
		<div class="filters-bar">
			<SearchInput
				bind:value={searchValue}
				onsearch={handleSearch}
				placeholder="Keresés (fájlnév, pár, UUID, típus...)"
			/>

			<select
				class="filter-select"
				value={data.filters.status ?? ''}
				onchange={(e) => updateFilter('status', (e.target as HTMLSelectElement).value || null)}
			>
				<option value="">Összes státusz</option>
				<option value="completed">Befejezett</option>
				<option value="uploading">Feltöltés</option>
				<option value="failed">Sikertelen</option>
				<option value="cancelled">Megszakítva</option>
			</select>

			<select
				class="filter-select"
				value={data.filters.media ?? ''}
				onchange={(e) => updateFilter('media', (e.target as HTMLSelectElement).value || null)}
			>
				<option value="">Összes típus</option>
				<option value="image">Kép</option>
				<option value="video">Videó</option>
				<option value="other">Egyéb</option>
			</select>



			<label class="checkbox-label">
				<input
					type="checkbox"
					checked={data.filters.trashed}
					onchange={(e) =>
						updateFilter('trashed', (e.target as HTMLInputElement).checked ? 'true' : null)}
				/>
				<span>Lomtár</span>
			</label>
		</div>

		<div class="table-wrapper">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Típus</th>
						<th>Fájlnév</th>
						<th>Pár</th>
						<th>Méret</th>
						<th>Státusz</th>
						<th>Feldolgozás</th>
						<th>Létrehozva</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.files as file (file.id)}
						{@const mimeIcon = getMimeIcon(file.mimeType)}
						<tr class="file-row" class:deleted={file.deletedAt} onclick={() => openFile(file)}>
							<td>
								<div class="file-icon">
									{#if mimeIcon === Image}
										<Image class="h-4 w-4" />
									{:else if mimeIcon === Video}
										<Video class="h-4 w-4" />
									{:else}
										<FileText class="h-4 w-4" />
									{/if}
								</div>
							</td>
							<td>
								<div class="file-name-cell">
									{#if file.uploadStatus === 'completed' && (file.mimeType.startsWith('image/') || file.mimeType.startsWith('video/'))}
										<img
											class="file-thumbnail"
											src="/api/admin/files/{file.id}/thumbnail?v={encodeURIComponent(thumbnailCacheKey(file))}"
											alt=""
											loading="lazy"
											decoding="async"
											onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
										/>
									{/if}
									<div class="file-name-details">
										<span class="file-name">{file.originalName}</span>
										<span class="file-mime">{file.mimeType}</span>
									</div>
								</div>
							</td>
							<td>
								<span class="couple-name">{data.coupleMap[file.coupleId] ?? 'Ismeretlen'}</span>
							</td>
							<td>{formatBytes(file.fileSize)}</td>
							<td>
								<Badge variant={getStatusVariant(file.uploadStatus)} label={file.uploadStatus} />
							</td>
							<td>
								{#if file.processingStatus}
									<Badge
										variant={getProcessingVariant(file.processingStatus)}
										label={file.processingStatus}
									/>
								{:else}
									<span class="text-dim">—</span>
								{/if}
							</td>
							<td>{formatTimestamp(file.createdAt)}</td>
							<td>
								<div class="row-actions">
									{#if file.uploadStatus === 'completed' && !file.deletedAt}
										<div class="download-menu-wrap">
											<button
												type="button"
												class="icon-btn"
												title="Letöltés"
												aria-label="Letöltés"
												aria-haspopup="menu"
												aria-expanded={openDownloadMenuId === file.id}
												aria-controls={openDownloadMenuId === file.id ? downloadMenuDomId(file.id) : undefined}
												onclick={(event) => toggleDownloadMenu(file.id, event)}
											>
												<Download class="h-3.5 w-3.5" />
											</button>
											{#if openDownloadMenuId === file.id}
												<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
												<div
													id={downloadMenuDomId(file.id)}
													class="download-menu"
													role="menu"
													tabindex="-1"
													transition:fly={{ y: -6, duration: 150, easing: cubicOut }}
													style={menuPosition
														? `top: ${menuPosition.top}px; left: ${menuPosition.left}px`
														: undefined}
													onclick={(e) => e.stopPropagation()}
												>
													<div class="download-menu-title">Verzió letöltése</div>
													{#each downloadOptions(file) as opt (opt.key)}
														<button type="button" class="download-menu-item" role="menuitem" onclick={(e) => downloadVariant(file, opt.variant, e)}>
															{opt.label}
														</button>
													{/each}
													<div class="download-menu-divider"></div>
													<button type="button" class="download-menu-item all" role="menuitem" onclick={(e) => downloadAllVersions(file, e)}>
														Összes verzió (ZIP)
													</button>
												</div>
											{/if}
										</div>
									{/if}
									{#if file.deletedAt}
										<button
											type="button"
											class="icon-btn danger"
											title="Végleges törlés"
											aria-label="Végleges törlés"
											onclick={(event) => confirmDelete(file, true, event)}
										>
											<Trash2 class="h-3.5 w-3.5" />
										</button>
									{:else}
										<button
											type="button"
											class="icon-btn warning"
											title="Lomtárba helyezés"
											aria-label="Lomtárba helyezés"
											onclick={(event) => confirmDelete(file, false, event)}
										>
											<Trash2 class="h-3.5 w-3.5" />
										</button>
									{/if}
								</div>
							</td>
						</tr>
					{:else}
						<tr class="empty-row">
							<td colspan="8" class="empty-cell">
								<div class="empty-state">
									<div class="empty-icon">
										<FolderOpen class="h-5 w-5" />
									</div>
									<span class="empty-title">Nem található fájl</span>
									<span class="empty-desc">Próbálj más keresést vagy szűrőt.</span>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if data.hasMore}
			<div class="load-more">
				<AnimatedButton variant="secondary" onclick={loadMore}>
					Továbbiak betöltése ({data.total - data.files.length} maradt)
				</AnimatedButton>
			</div>
		{/if}
	</AnimatedCard>
</div>

<Drawer bind:open={drawerOpen} title="Fájl részletek" onclose={closeDrawer}>
	{#if selectedFile}
		<div class="drawer-content">
			{#if previewLoading}
				<div class="file-preview-message" role="status">Fájl betöltése…</div>
			{:else if previewError}
				<div class="file-preview-message error" role="alert">{previewError}</div>
			{:else if previewUrl && selectedFile.mimeType.startsWith('image/')}
				<a href={previewUrl} target="_blank" rel="noopener noreferrer" class="file-preview-link">
					<img class="file-preview" src={previewUrl} alt={selectedFile.originalName} />
				</a>
			{:else if previewUrl && selectedFile.mimeType.startsWith('video/')}
				<!-- svelte-ignore a11y_media_has_caption -->
				<video class="file-preview" src={previewUrl} controls preload="metadata">
					A böngésző nem támogatja a videó lejátszását.
				</video>
			{:else if previewUrl}
				<a href={previewUrl} target="_blank" rel="noopener noreferrer" class="file-open-link">
					Fájl megnyitása új lapon
				</a>
			{/if}

			<div class="detail-grid">
				<div class="detail-item">
					<span class="detail-label">Fájlnév</span>
					<span class="detail-value">{selectedFile.originalName}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">MIME típus</span>
					<span class="detail-value">{selectedFile.mimeType}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Méret</span>
					<span class="detail-value">{formatBytes(selectedFile.fileSize)}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Pár</span>
					<span class="detail-value">{data.coupleMap[selectedFile.coupleId] ?? 'Ismeretlen'}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Entitás típus</span>
					<span class="detail-value">{selectedFile.entityType ?? '—'}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Státusz</span>
					<Badge
						variant={getStatusVariant(selectedFile.uploadStatus)}
						label={selectedFile.uploadStatus}
					/>
				</div>
				<div class="detail-item">
					<span class="detail-label">Feldolgozás</span>
					{#if selectedFile.processingStatus}
						<Badge
							variant={getProcessingVariant(selectedFile.processingStatus)}
							label={selectedFile.processingStatus}
						/>
					{:else}
						<span class="text-dim">—</span>
					{/if}
				</div>
				<div class="detail-item">
					<span class="detail-label">Létrehozva</span>
					<span class="detail-value">{formatTimestamp(selectedFile.createdAt)}</span>
				</div>
				{#if selectedFile.checksum}
					<div class="detail-item full-width">
						<span class="detail-label">SHA-256</span>
						<span class="detail-value mono">{selectedFile.checksum}</span>
					</div>
				{/if}
				{#if selectedFile.processedKeys}
					<div class="detail-item full-width">
						<span class="detail-label">Feldolgozott változatok</span>
						<div class="processed-keys">
							{#each Object.entries(selectedFile.processedKeys) as [key] (key)}
								<span class="key-tag">{key}</span>
							{/each}
						</div>
					</div>
				{/if}
			</div>

			<div class="drawer-actions">
				{#if selectedFile.uploadStatus === 'completed' && !selectedFile.deletedAt}
					<div class="download-menu-wrap drawer-download-wrap">
						<AnimatedButton
							variant="secondary"
							size="sm"
							aria-haspopup="menu"
							aria-expanded={openDownloadMenuId === 'drawer:' + selectedFile.id}
							aria-controls={openDownloadMenuId === 'drawer:' + selectedFile.id ? downloadMenuDomId('drawer:' + selectedFile.id) : undefined}
							onclick={(e) => toggleDownloadMenu('drawer:' + selectedFile!.id, e)}
						>
							<Download class="h-4 w-4" />
							<span>Letöltés</span>
						</AnimatedButton>
						{#if openDownloadMenuId === 'drawer:' + selectedFile.id}
							<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
							<div
								id={downloadMenuDomId('drawer:' + selectedFile.id)}
								class="download-menu drawer-menu"
								role="menu"
								tabindex="-1"
								transition:fly={{ y: -6, duration: 150, easing: cubicOut }}
								style={menuPosition
									? `top: ${menuPosition.top}px; left: ${menuPosition.left}px`
									: undefined}
								onclick={(e) => e.stopPropagation()}
							>
								<div class="download-menu-title">Verzió letöltése</div>
								{#each downloadOptions(selectedFile) as opt (opt.key)}
									<button type="button" class="download-menu-item" role="menuitem" onclick={(e) => downloadVariant(selectedFile!, opt.variant, e)}>
										{opt.label}
									</button>
								{/each}
								<div class="download-menu-divider"></div>
								<button type="button" class="download-menu-item all" role="menuitem" onclick={(e) => downloadAllVersions(selectedFile!, e)}>
									Összes verzió (ZIP)
								</button>
							</div>
						{/if}
					</div>
				{/if}
				{#if selectedFile.deletedAt}
					<AnimatedButton
						variant="danger"
						size="sm"
						onclick={() => confirmDelete(selectedFile!, true)}
					>
						<Trash2 class="h-4 w-4" />
						<span>Végleges törlés</span>
					</AnimatedButton>
				{:else}
					<AnimatedButton
						variant="danger"
						size="sm"
						onclick={() => confirmDelete(selectedFile!, false)}
					>
						<Trash2 class="h-4 w-4" />
						<span>Lomtárba helyezés</span>
					</AnimatedButton>
				{/if}
			</div>
		</div>
	{/if}
</Drawer>

<Dialog
	open={pendingDeletion !== null}
	title={pendingDeletion?.permanent
		? 'Végleges törlés megerősítése'
		: 'Lomtárba helyezés megerősítése'}
	description={pendingDeletion?.permanent
		? `Biztosan végleg törlöd ezt a fájlt: ${pendingDeletion.fileName}? Ez a művelet nem vonható vissza.`
		: `Biztosan a lomtárba helyezed ezt a fájlt: ${pendingDeletion?.fileName}?`}
	onClose={() => (pendingDeletion = null)}
>
	<div class="flex flex-col gap-3 sm:flex-row">
		<AnimatedButton variant="secondary" onclick={() => (pendingDeletion = null)} fullWidth>
			Mégsem
		</AnimatedButton>
		{#if pendingDeletion}
			<form method="POST" action="?/deleteFile" use:enhance class="contents">
				<input type="hidden" name="fileId" value={pendingDeletion.fileId} />
				{#if pendingDeletion.permanent}
					<input type="hidden" name="permanent" value="true" />
				{/if}
				<AnimatedButton type="submit" variant="danger" fullWidth>
					{pendingDeletion.permanent ? 'Igen, végleg törlöm' : 'Igen, lomtárba helyezem'}
				</AnimatedButton>
			</form>
		{/if}
	</div>
</Dialog>

<Dialog
	open={pendingBulkAction !== null}
	title={pendingBulkAction === 'clearTrash'
		? 'Lomtár végleges ürítése'
		: 'Hibás feltöltések lomtárba helyezése'}
	description={pendingBulkAction === 'clearTrash'
		? `Biztosan véglegesen törlöd a lomtárban lévő összes fájlt és azok R2-objektumait (${data.trashCount} fájl)? Ez nem vonható vissza.`
		: 'Biztosan a lomtárba helyezed az összes nem törölt, hibás feltöltést? A fájlok a lomtárból később véglegesen törölhetők.'}
	onClose={() => (pendingBulkAction = null)}
>
	<div class="flex flex-col gap-3 sm:flex-row">
		<AnimatedButton variant="secondary" onclick={() => (pendingBulkAction = null)} fullWidth>
			Mégsem
		</AnimatedButton>
		{#if pendingBulkAction === 'failedUploadsToTrash'}
			<form method="POST" action="?/moveFailedUploadsToTrash" use:enhance class="contents">
				<AnimatedButton type="submit" variant="danger" fullWidth>
					Igen, lomtárba helyezem
				</AnimatedButton>
			</form>
		{:else if pendingBulkAction === 'clearTrash'}
			<form method="POST" action="?/clearTrash" use:enhance class="contents">
				<AnimatedButton type="submit" variant="danger" fullWidth>
					Igen, véglegesen törlöm
				</AnimatedButton>
			</form>
		{/if}
	</div>
</Dialog>

<style>
	.files-page {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.page-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.header-actions {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.bulk-result {
		color: var(--text-secondary);
		font-size: 0.875rem;
	}

	.download-error {
		padding: 0.75rem 1rem;
		border-radius: 10px;
		background: var(--color-status-cancelled-muted);
		color: var(--color-status-cancelled);
		font-size: 0.875rem;
	}

	.page-title {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	.page-subtitle {
		font-size: 0.875rem;
		color: var(--text-secondary);
		margin-top: 0.25rem;
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 1rem;
	}

	.stat-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem;
	}

	.stat-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 12px;
	}

	.stat-icon.storage {
		background: var(--color-status-planned-muted);
		color: var(--color-status-planned);
	}

	.stat-icon.images {
		background: var(--color-status-completed-muted);
		color: var(--color-status-completed);
	}

	.stat-icon.processing {
		background: var(--color-status-idea-muted);
		color: var(--color-status-idea);
	}

	.stat-icon.errors {
		background: var(--color-status-cancelled-muted);
		color: var(--color-status-cancelled);
	}

	.stat-content {
		display: flex;
		flex-direction: column;
	}

	.stat-value {
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	.stat-label {
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	.stat-detail {
		font-size: 0.7rem;
		color: var(--text-muted);
		margin-top: 0.125rem;
	}

	.filters-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
	}

	.filter-select {
		padding: 0.5rem 0.75rem;
		border-radius: 10px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.8rem;
		color: var(--text-primary);
		cursor: pointer;
	}

	.filter-select:focus {
		border-color: var(--accent);
		outline: none;
	}

	.checkbox-label {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.8rem;
		color: var(--text-secondary);
		cursor: pointer;
	}

	.checkbox-label input {
		accent-color: var(--accent);
	}

	.table-wrapper {
		overflow-x: auto;
	}

	.admin-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		background: transparent;
	}

	.admin-table th {
		padding: 0.75rem 1rem;
		text-align: left;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-muted);
		border-bottom: 1px solid var(--border);
	}

	.admin-table td {
		padding: 0.625rem 1rem;
		border-bottom: 1px solid var(--border);
		font-size: 0.8rem;
	}

	.file-row {
		cursor: pointer;
		transition: background 0.15s ease;
	}

	.file-row:hover td {
		background: var(--border-muted);
	}

	.file-row.deleted td {
		opacity: 0.5;
	}

	.file-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 8px;
		background: var(--bg-secondary);
		color: var(--text-secondary);
	}

	.file-name {
		display: block;
		font-weight: 500;
		color: var(--text-primary);
		word-break: break-all;
		max-width: 300px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file-name-cell {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;
	}

	.file-name-details {
		min-width: 0;
	}

	.file-thumbnail {
		width: 2.5rem;
		height: 2.5rem;
		flex: 0 0 2.5rem;
		border-radius: 6px;
		background: var(--bg-secondary);
		object-fit: cover;
	}

	.file-mime {
		display: block;
		font-size: 0.7rem;
		color: var(--text-muted);
	}

	.couple-name {
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.text-dim {
		color: var(--text-muted);
	}

	.row-actions {
		display: flex;
		gap: 0.375rem;
		justify-content: flex-end;
	}

	.download-menu-wrap {
		display: inline-flex;
	}

	.download-menu {
		position: fixed;
		z-index: 1000;
		display: flex;
		width: max-content;
		min-width: 13rem;
		max-width: calc(100vw - 1rem);
		max-height: min(24rem, calc(100vh - 1rem));
		flex-direction: column;
		overflow-y: auto;
		padding: 0.375rem;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		box-shadow: 0 12px 32px rgb(0 0 0 / 18%);
	}

	.download-menu-title {
		padding: 0.5rem 0.625rem;
		color: var(--text-muted);
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.download-menu-item {
		width: 100%;
		padding: 0.625rem;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: var(--text-primary);
		font: inherit;
		font-size: 0.8rem;
		text-align: left;
		cursor: pointer;
	}

	.download-menu-item:hover,
	.download-menu-item:focus-visible {
		background: var(--bg-secondary);
		outline: none;
	}

	.download-menu-item.all {
		font-weight: 600;
	}

	.download-menu-divider {
		height: 1px;
		margin: 0.25rem 0.375rem;
		background: var(--border);
	}

	.icon-btn:not(.danger, .warning):hover,
	.icon-btn[aria-expanded='true'] {
		background: var(--bg-secondary);
		color: var(--text-primary);
	}

	.icon-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.75rem;
		height: 1.75rem;
		border: none;
		border-radius: 6px;
		cursor: pointer;
		transition: all 0.15s ease;
		background: transparent;
	}

	.icon-btn.warning {
		color: var(--text-muted);
	}

	.icon-btn.warning:hover {
		color: var(--color-status-idea);
		background: var(--color-status-idea-muted);
	}

	.icon-btn.danger {
		color: var(--text-muted);
	}

	.icon-btn.danger:hover {
		color: var(--color-status-cancelled);
		background: var(--color-status-cancelled-muted);
	}

	.empty-row:hover td {
		background: transparent;
	}

	.empty-cell {
		padding: 2.5rem 1rem !important;
	}

	.empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		text-align: center;
		color: var(--text-muted);
	}

	.empty-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		margin-bottom: 0.25rem;
		border-radius: 12px;
		background: var(--bg-secondary);
		color: var(--text-secondary);
	}

	.empty-title {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-primary);
	}

	.empty-desc {
		font-size: 0.8rem;
		color: var(--text-muted);
	}

	.load-more {
		display: flex;
		justify-content: center;
		padding: 1rem;
	}

	/* Drawer */
	.drawer-content {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.file-preview {
		display: block;
		width: 100%;
		max-height: 55vh;
		border-radius: 12px;
		background: var(--bg-secondary);
		object-fit: contain;
	}

	.file-preview-link {
		display: block;
	}

	.file-preview-message {
		padding: 1rem;
		border-radius: 10px;
		background: var(--bg-secondary);
		color: var(--text-secondary);
		font-size: 0.875rem;
	}

	.file-preview-message.error {
		color: var(--color-status-cancelled);
	}

	.file-open-link {
		color: var(--color-status-planned);
		font-size: 0.875rem;
		text-decoration: underline;
	}

	.detail-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.detail-item {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.detail-item.full-width {
		grid-column: 1 / -1;
	}

	.detail-label {
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-muted);
	}

	.detail-value {
		font-size: 0.85rem;
		color: var(--text-primary);
		word-break: break-all;
	}

	.detail-value.mono {
		font-family: monospace;
		font-size: 0.7rem;
	}

	.processed-keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		margin-top: 0.25rem;
	}

	.key-tag {
		padding: 0.2rem 0.5rem;
		border-radius: 6px;
		background: var(--bg-secondary);
		font-size: 0.7rem;
		color: var(--text-secondary);
		font-family: monospace;
	}

	.drawer-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
	}

	:global(.spin) {
		animation: spin 1s linear infinite;
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	@media (max-width: 768px) {
		.header-actions {
			width: 100%;
			justify-content: stretch;
		}

		.header-actions :global(button) {
			flex: 1 1 10rem;
		}

		.stats-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.75rem;
		}

		.stat-card {
			align-items: flex-start;
			gap: 0.625rem;
			padding: 0.875rem;
		}

		.stat-content {
			min-width: 0;
		}

		.stat-detail {
			overflow-wrap: anywhere;
		}

		.filters-bar {
			align-items: stretch;
			padding: 0.875rem;
		}

		.filters-bar :global(input),
		.filter-select {
			width: 100%;
			min-width: 0;
		}

		.checkbox-label {
			padding: 0.25rem 0;
		}

		.table-wrapper {
			overflow: visible;
		}

		.admin-table,
		.admin-table tbody {
			display: block;
			width: 100%;
		}

		.admin-table thead {
			display: none;
		}

		.admin-table .file-row {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 0.75rem;
			padding: 1rem 0.875rem;
			border-bottom: 1px solid var(--border);
		}

		.admin-table .file-row td {
			display: flex;
			min-width: 0;
			align-items: flex-start;
			justify-content: space-between;
			gap: 0.5rem;
			padding: 0;
			border: 0;
			font-size: 0.75rem;
		}

		.admin-table .file-row td::before {
			flex: 0 0 auto;
			color: var(--text-muted);
			font-size: 0.65rem;
			font-weight: 600;
		}

		.admin-table .file-row td:nth-child(1) {
			position: absolute;
			top: 1rem;
			left: 0.875rem;
		}

		.admin-table .file-row td:nth-child(2) {
			grid-column: 1 / -1;
			padding-left: 2.5rem;
		}

		.admin-table .file-row td:nth-child(2)::before {
			content: none;
		}

		.admin-table .file-row td:nth-child(3)::before {
			content: 'Pár';
		}

		.admin-table .file-row td:nth-child(4)::before {
			content: 'Méret';
		}

		.admin-table .file-row td:nth-child(5)::before {
			content: 'Státusz';
		}

		.admin-table .file-row td:nth-child(6)::before {
			content: 'Feldolgozás';
		}

		.admin-table .file-row td:nth-child(7) {
			grid-column: 1 / -1;
		}

		.admin-table .file-row td:nth-child(7)::before {
			content: 'Létrehozva';
		}

		.admin-table .file-row td:nth-child(8) {
			grid-column: 1 / -1;
			justify-content: flex-end;
		}

		.file-name {
			max-width: none;
			white-space: normal;
			overflow-wrap: anywhere;
		}

		.file-name-cell {
			width: 100%;
		}

		.couple-name {
			text-align: right;
			overflow-wrap: anywhere;
		}

		.admin-table .empty-row {
			display: block;
			padding: 0;
			border-bottom: 0;
		}

		.admin-table .empty-row .empty-cell {
			display: block;
			padding: 2rem 1rem !important;
		}

		.admin-table .empty-row .empty-cell::before {
			content: none;
		}
	}

	@media (max-width: 420px) {
		.header-actions {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.header-actions :global(button) {
			min-width: 0;
			padding-inline: 0.625rem;
			font-size: 0.75rem;
		}

		.stats-grid {
			gap: 0.5rem;
		}

		.stat-card {
			flex-direction: column;
			padding: 0.75rem;
		}

		.stat-value {
			font-size: 1.1rem;
		}
	}
</style>
