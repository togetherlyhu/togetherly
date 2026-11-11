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
	import { onMount } from 'svelte';
	import {
		RefreshCw,
		Trash2,
		HardDrive,
		Image,
		Video,
		FileText,
		Loader2,
		FolderOpen,
		XCircle
	} from 'lucide-svelte';

	let { data, form }: { data: import('./$types').PageData; form: import('./$types').ActionData } =
		$props();

	let refreshing = $state(false);
	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.search ?? '');
	let drawerOpen = $state(false);
	let selectedFile = $state<(typeof data.files)[0] | null>(null);
	let previewUrl = $state<string | null>(null);
	let previewLoading = $state(false);
	let previewError = $state<string | null>(null);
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
		if (searchValue) {
			url.searchParams.set('search', searchValue);
		} else {
			url.searchParams.delete('search');
		}
		url.searchParams.delete('cursor');
		goto(url.toString());
	}

	function updateFilter(key: string, value: string | null) {
		const url = new URL($page.url);
		if (value) {
			url.searchParams.set(key, value);
		} else {
			url.searchParams.delete(key);
		}
		url.searchParams.delete('cursor');
		goto(url.toString());
	}

	function loadMore() {
		if (!data.nextCursor) return;
		const url = new URL($page.url);
		url.searchParams.set('cursor', data.nextCursor);
		goto(url.toString());
	}

	async function openFile(file: (typeof data.files)[0]) {
		selectedFile = file;
		drawerOpen = true;
		previewUrl = null;
		previewError = null;
		if (file.uploadStatus !== 'completed' || file.deletedAt) return;

		previewLoading = true;
		try {
			const response = await fetch(`/api/admin/files/${file.id}/url`);
			const result = await response.json();
			if (!response.ok) throw new Error(result.error ?? 'A fájl nem nyitható meg.');
			if (selectedFile?.id === file.id) previewUrl = result.url;
		} catch (error) {
			if (selectedFile?.id === file.id) {
				previewError = error instanceof Error ? error.message : 'A fájl nem nyitható meg.';
			}
		} finally {
			if (selectedFile?.id === file.id) previewLoading = false;
		}
	}

	function closeDrawer() {
		drawerOpen = false;
		selectedFile = null;
		previewUrl = null;
		previewError = null;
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
				placeholder="Fájlnév keresése..."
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
				value={data.filters.coupleId ?? ''}
				onchange={(e) => updateFilter('coupleId', (e.target as HTMLSelectElement).value || null)}
			>
				<option value="">Összes pár</option>
				{#each data.allCouples as couple (couple.id)}
					<option value={couple.id}>{couple.name}</option>
				{/each}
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
									{#if file.uploadStatus === 'completed' && file.mimeType.startsWith('image/')}
										<img
											class="file-thumbnail"
											src="/api/admin/files/{file.id}/thumbnail"
											alt=""
											loading="lazy"
											decoding="async"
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
						<tr>
							<td colspan="8" class="empty-state">
								<FolderOpen class="h-8 w-8" />
								<span>Nem található fájl</span>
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

	.empty-state {
		text-align: center;
		padding: 3rem 1rem !important;
		color: var(--text-muted);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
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
