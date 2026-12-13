<script lang="ts">
	import { goto, invalidateAll, beforeNavigate } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Drawer from '$lib/components/ui/Drawer.svelte';
	import JsonViewer from '$lib/components/ui/JsonViewer.svelte';
	import CodeBlock from '$lib/components/ui/CodeBlock.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import FilterDropdown from '$lib/components/ui/FilterDropdown.svelte';
	import {
		RefreshCw,
		Copy,
		Check,
		ExternalLink,
		ArrowDown,
		Clock,
		User,
		Globe,
		Monitor,
		Link2
	} from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';
	import { onMount } from 'svelte';
	import { sseClient } from '$lib/client/sse';
	import { toastStore } from '$lib/stores/toast.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let refreshing = $state(false);
	let exportingLogs = $state(false);
	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.search ?? '');
	let drawerOpen = $state(false);
	// svelte-ignore state_referenced_locally
	let selectedLog = $state(data.selectedLog);
	// svelte-ignore state_referenced_locally
	let relatedLogs = $state(data.relatedLogs);
	let copyingJson = $state(false);
	let copyingStack = $state(false);
	let navigating = $state(false);
	let lastFormResult: typeof form | undefined;

	beforeNavigate(() => {
		navigating = true;
	});

	const levelOptions = [
		{ value: 'INFO', label: 'Info' },
		{ value: 'SUCCESS', label: 'Siker' },
		{ value: 'WARNING', label: 'Figyelmeztetés' },
		{ value: 'ERROR', label: 'Hiba' },
		{ value: 'CRITICAL', label: 'Kritikus' },
		{ value: 'AUDIT', label: 'Audit' }
	];

	const categoryOptions = [
		{ value: 'Authentication', label: 'Hitelesítés' },
		{ value: 'Space', label: 'Tér' },
		{ value: 'Date', label: 'Randi' },
		{ value: 'Memory', label: 'Emlék' },
		{ value: 'Upload', label: 'Feltöltés' },
		{ value: 'Invitation', label: 'Meghívás' },
		{ value: 'Email', label: 'Email' },
		{ value: 'Admin', label: 'Admin' },
		{ value: 'API', label: 'API' },
		{ value: 'Database', label: 'Adatbázis' },
		{ value: 'Storage', label: 'Tárhely' },
		{ value: 'System', label: 'Rendszer' },
		{ value: 'Security', label: 'Biztonság' },
		{ value: 'Validation', label: 'Érvényesítés' }
	];

	const resolvedOptions = [
		{ value: 'false', label: 'Megoldatlan' },
		{ value: 'true', label: 'Megoldva' }
	];

	const sourceOptions = [
		{ value: 'server', label: 'Szerver' },
		{ value: 'client', label: 'Kliens' }
	];

	function levelVariant(level: string) {
		switch (level) {
			case 'INFO':
				return 'info';
			case 'SUCCESS':
				return 'success';
			case 'WARNING':
				return 'warning';
			case 'ERROR':
				return 'error';
			case 'CRITICAL':
				return 'critical';
			case 'AUDIT':
				return 'audit';
			default:
				return 'info';
		}
	}

	const RESOLVABLE_LEVELS = new Set(['WARNING', 'ERROR', 'CRITICAL']);
	function canResolve(level: string) {
		return RESOLVABLE_LEVELS.has(level);
	}

	function formatTime(date: Date | string) {
		const d = new Date(date);
		return d.toLocaleString('hu-HU', {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	function formatDate(date: Date | string) {
		const d = new Date(date);
		return d.toLocaleDateString('hu-HU');
	}

	function formatDateTime(date: Date | string) {
		const d = new Date(date);
		return d.toLocaleString('hu-HU');
	}

	function updateFilters(key: string, value: string) {
		const url = new URL($page.url);
		if (value) {
			url.searchParams.set(key, value);
		} else {
			url.searchParams.delete(key);
		}
		url.searchParams.delete('cursor');
		goto(url.toString());
	}

	function handleSearch() {
		updateFilters('search', searchValue);
	}

	function openLog(log: (typeof data.logs)[0]) {
		selectedLog = log;
		relatedLogs = [];
		drawerOpen = true;
		const url = new URL($page.url);
		url.searchParams.set('logId', log.id);
		history.replaceState({}, '', url.toString());
	}

	function closeDrawer() {
		drawerOpen = false;
		const url = new URL($page.url);
		url.searchParams.delete('logId');
		history.replaceState({}, '', url.toString());
	}

	function loadMore() {
		if (data.nextCursor) {
			const url = new URL($page.url);
			url.searchParams.set('cursor', data.nextCursor);
			goto(url.toString());
		}
	}

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		refreshing = false;
	}

	async function exportLogs() {
		if (exportingLogs) return;
		exportingLogs = true;

		try {
			const query = new URLSearchParams(
				Object.entries(data.filters)
					.filter(([, value]) => value)
					.map(([key, value]) => [key, String(value)])
			).toString();
			const response = await fetch(`/api/admin/logs/export${query ? `?${query}` : ''}`);
			if (!response.ok) {
				throw new Error(
					response.status === 401 || response.status === 403
						? 'Nincs jogosultságod a naplóexport letöltéséhez.'
						: 'Nem sikerült létrehozni a naplóexportot.'
				);
			}

			const blob = await response.blob();
			const filename =
				response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/i)?.[1] ??
				`togetherly-audit-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.xlsx`;
			const downloadUrl = URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = downloadUrl;
			link.download = filename;
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
			toastStore.success('A naplóexport elkészült, a letöltés elindult.');
		} catch (error) {
			toastStore.error(
				error instanceof Error ? error.message : 'Nem sikerült létrehozni a naplóexportot.'
			);
		} finally {
			exportingLogs = false;
		}
	}

	async function copyJson() {
		if (!selectedLog) return;
		try {
			await navigator.clipboard.writeText(JSON.stringify(selectedLog, null, 2));
			copyingJson = true;
			setTimeout(() => (copyingJson = false), 2000);
		} catch {
			toastStore.error('Nem sikerült másolni a naplóbejegyzést.');
		}
	}

	async function copyStackTrace() {
		if (!selectedLog?.stackTrace) return;
		try {
			await navigator.clipboard.writeText(selectedLog.stackTrace);
			copyingStack = true;
			setTimeout(() => (copyingStack = false), 2000);
		} catch {
			toastStore.error('Nem sikerült másolni a veremnyomot.');
		}
	}

	onMount(() => {
		const unsubLog = sseClient.on('log', () => {
			if (!navigating) invalidateAll().catch(() => {});
		});

		if (data.selectedLog) {
			drawerOpen = true;
		}

		return () => {
			unsubLog();
		};
	});

	$effect(() => {
		if (!form || form === lastFormResult) return;
		lastFormResult = form;
		if (form?.error) {
			toastStore.error(form.error);
			return;
		}
		if (form?.success) {
			toastStore.success('A naplóbejegyzés megoldottnak jelölve.');
			invalidateAll().catch(() => {
				toastStore.error('Nem sikerült frissíteni a naplóbejegyzéseket.');
			});
		}
	});

	$effect(() => {
		if (data.selectedLog) {
			selectedLog = data.selectedLog;
		}
	});
</script>

<svelte:head>
	<title>Naplók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="font-serif text-3xl text-text-primary">Naplók</h1>
		<div class="flex items-center gap-2">
			<AnimatedButton
				onclick={exportLogs}
				variant="secondary"
				size="sm"
				icon={ArrowDown}
				disabled={exportingLogs}
				loading={exportingLogs}
			>
				{exportingLogs ? 'Exportálás...' : 'Excel exportálása'}
			</AnimatedButton>
			<button
				onclick={refresh}
				disabled={refreshing}
				class="rounded-full p-2 text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned disabled:opacity-50"
			>
				<RefreshCw class="h-5 w-5 {refreshing ? 'animate-spin' : ''}" />
			</button>
		</div>
	</div>

	<AnimatedCard>
		<div class="filters-bar">
			<div class="search-area">
				<SearchInput
					bind:value={searchValue}
					onsearch={handleSearch}
					placeholder="Keresés eseményben, üzenetben..."
				/>
			</div>
			<div class="filter-group">
				<FilterDropdown
					value={data.filters.level ?? ''}
					label="Szint"
					options={levelOptions}
					onchange={(val) => updateFilters('level', val)}
				/>
				<FilterDropdown
					value={data.filters.category ?? ''}
					label="Kategória"
					options={categoryOptions}
					onchange={(val) => updateFilters('category', val)}
				/>
				<FilterDropdown
					value={data.filters.resolved ?? ''}
					label="Státusz"
					options={resolvedOptions}
					onchange={(val) => updateFilters('resolved', val)}
				/>
				<FilterDropdown
					value={data.filters.source ?? ''}
					label="Forrás"
					options={sourceOptions}
					onchange={(val) => updateFilters('source', val)}
				/>
			</div>
		</div>
	</AnimatedCard>

	{#if data.logs.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Nincsenek naplóbejegyzések.</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Idő</th>
						<th>Szint</th>
						<th>Forrás</th>
						<th>Kategória</th>
						<th>Esemény</th>
						<th>Felhasználó</th>
						<th>Útvonal</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.logs as log (log.id)}
						{@const isResolved = String(log.resolved) === 'true'}
						<tr
							class="log-row"
							class:unread={(log.level === 'ERROR' || log.level === 'CRITICAL') && !isResolved}
							class:resolved={isResolved}
							onclick={() => openLog(log)}
						>
							<td class="whitespace-nowrap text-xs text-text-muted">
								{formatDate(log.createdAt)}
								<br />
								{formatTime(log.createdAt)}
							</td>
							<td>
								<Badge variant={levelVariant(log.level)} label={log.level} />
							</td>
							<td>
								{#if log.source === 'client'}
									<Badge variant="warning" label="Kliens" />
								{:else}
									<span class="text-xs text-text-muted">Szerver</span>
								{/if}
							</td>
							<td class="text-sm text-text-secondary">{log.category}</td>
							<td class="max-w-xs truncate text-sm font-medium text-text-primary">{log.event}</td>
							<td class="text-sm text-text-secondary">
								{#if log.userName}<span>{log.userName}</span>{/if}
								{#if log.userId}
									<span class="block max-w-36 truncate font-mono text-[0.65rem] text-text-muted"
										>{log.userId}</span
									>
								{:else if !log.userName}
									<span>—</span>
								{/if}
							</td>
							<td class="max-w-50 truncate text-xs text-text-muted">{log.route ?? '—'}</td>
							<td>
								<button
									class="rounded-full p-1.5 text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned"
									onclick={(e) => {
										e.stopPropagation();
										openLog(log);
									}}
									aria-label="Részletek"
								>
									<ExternalLink class="h-4 w-4" />
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if data.hasMore}
			<div class="flex justify-center">
				<AnimatedButton variant="secondary" onclick={loadMore}>
					<ArrowDown class="h-4 w-4" />
					Továbbiak betöltése
				</AnimatedButton>
			</div>
		{/if}
	{/if}
</div>

<Drawer bind:open={drawerOpen} title="Napló részletei" onclose={closeDrawer}>
	{#if selectedLog}
		<div class="drawer-sections">
			<div class="detail-grid">
				<div class="detail-item">
					<span class="detail-label">
						<Clock class="inline h-3.5 w-3.5" /> Idő
					</span>
					<span class="detail-value">{formatDateTime(selectedLog.createdAt)}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Szint</span>
					<Badge variant={levelVariant(selectedLog.level)} label={selectedLog.level} />
				</div>
				<div class="detail-item">
					<span class="detail-label">Forrás</span>
					{#if selectedLog.source === 'client'}
						<Badge variant="warning" label="Kliens" />
					{:else}
						<span class="detail-value">Szerver</span>
					{/if}
				</div>
				<div class="detail-item">
					<span class="detail-label">Kategória</span>
					<span class="detail-value">{selectedLog.category}</span>
				</div>
				{#if canResolve(selectedLog.level)}
					<div class="detail-item">
						<span class="detail-label">Státusz</span>
						<span
							class="detail-value"
							class:text-green-600={String(selectedLog.resolved) === 'true'}
						>
							{String(selectedLog.resolved) === 'true' ? 'Megoldva' : 'Megoldatlan'}
						</span>
					</div>
				{/if}
			</div>

			<div class="detail-section">
				<h3 class="section-title">Esemény</h3>
				<p class="text-sm text-text-primary">{selectedLog.event}</p>
			</div>

			{#if selectedLog.message}
				<div class="detail-section">
					<h3 class="section-title">Üzenet</h3>
					<p class="text-sm text-text-secondary">{selectedLog.message}</p>
				</div>
			{/if}

			<div class="detail-grid">
				{#if selectedLog.userName || selectedLog.userId}
					<div class="detail-item">
						<span class="detail-label">
							<User class="inline h-3.5 w-3.5" /> Műveletet végrehajtó felhasználó
						</span>
						{#if selectedLog.userName}
							<span class="detail-value"
								>{selectedLog.userName}{selectedLog.userEmail
									? ` (${selectedLog.userEmail})`
									: ''}</span
							>
						{/if}
						{#if selectedLog.userId}
							<span class="detail-value font-mono text-xs">ID: {selectedLog.userId}</span>
						{/if}
					</div>
				{/if}
				{#if selectedLog.spaceName}
					<div class="detail-item">
						<span class="detail-label">Tér</span>
						<span class="detail-value">{selectedLog.spaceName}</span>
					</div>
				{/if}
				{#if selectedLog.route}
					<div class="detail-item">
						<span class="detail-label">
							<Link2 class="inline h-3.5 w-3.5" /> Útvonal
						</span>
						<span class="detail-value">{selectedLog.method} {selectedLog.route}</span>
					</div>
				{/if}
				{#if selectedLog.ip}
					<div class="detail-item">
						<span class="detail-label">
							<Globe class="inline h-3.5 w-3.5" /> IP
						</span>
						<span class="detail-value">{selectedLog.ip}</span>
					</div>
				{/if}
				{#if selectedLog.userAgent}
					<div class="detail-item full-width">
						<span class="detail-label">
							<Monitor class="inline h-3.5 w-3.5" /> Böngésző
						</span>
						<span class="detail-value text-xs break-all">{selectedLog.userAgent}</span>
					</div>
				{/if}
				{#if selectedLog.requestId}
					<div class="detail-item full-width">
						<span class="detail-label">Kérés azonosító</span>
						<span class="detail-value font-mono text-xs">{selectedLog.requestId}</span>
					</div>
				{/if}
			</div>

			{#if selectedLog.stackTrace}
				<div class="detail-section">
					<div class="flex items-center justify-between">
						<h3 class="section-title">Veremkimenet</h3>
						<button class="copy-small-btn" onclick={copyStackTrace}>
							{#if copyingStack}
								<Check class="h-3.5 w-3.5 text-green-600" />
							{:else}
								<Copy class="h-3.5 w-3.5" />
							{/if}
							Másolás
						</button>
					</div>
					<CodeBlock code={selectedLog.stackTrace} language="text" />
				</div>
			{/if}

			{#if selectedLog.metadata && Object.keys(selectedLog.metadata).length > 0}
				<div class="detail-section">
					<div class="flex items-center justify-between">
						<h3 class="section-title">Metaadatok</h3>
						<button class="copy-small-btn" onclick={copyJson}>
							{#if copyingJson}
								<Check class="h-3.5 w-3.5 text-green-600" />
							{:else}
								<Copy class="h-3.5 w-3.5" />
							{/if}
							Másolás
						</button>
					</div>
					<JsonViewer data={selectedLog.metadata} label="JSON" />
				</div>
			{/if}

			{#if relatedLogs.length > 0}
				<div class="detail-section">
					<h3 class="section-title">Kapcsolódó naplók ({relatedLogs.length})</h3>
					<div class="space-y-2">
						{#each relatedLogs as related (related.id)}
							<button
								class="related-log-btn"
								onclick={() => {
									selectedLog = related;
								}}
							>
								<Badge variant={levelVariant(related.level)} label={related.level} />
								<span class="text-sm text-text-secondary">{related.event}</span>
								<span class="text-xs text-text-muted">{formatTime(related.createdAt)}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if canResolve(selectedLog.level) && String(selectedLog.resolved) !== 'true'}
				<div class="detail-section">
					<form method="POST" action="?/resolveLog" use:enhance>
						<input type="hidden" name="logId" value={selectedLog.id} />
						<AnimatedButton type="submit" variant="secondary" fullWidth>
							Megoldva jelölés
						</AnimatedButton>
					</form>
				</div>
			{/if}
		</div>
	{/if}
</Drawer>

<style>
	.filters-bar {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		width: 100%;
	}

	.search-area {
		width: 100%;
	}

	.filter-group {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	@media (min-width: 640px) {
		.filters-bar {
			flex-direction: row;
			align-items: center;
		}
		.search-area {
			flex: 1;
			min-width: 0;
		}
	}

	.admin-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border-radius: 16px;
		border: 1px solid var(--border);
		overflow: hidden;
		font-size: 0.9rem;
	}
	.admin-table th {
		padding: 0.75rem 1rem;
		text-align: left;
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--accent);
		background: var(--bg-secondary);
		border-bottom: 1px solid var(--border);
	}
	.admin-table td {
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--border);
		color: var(--text-secondary);
	}
	.admin-table tr:last-child td {
		border-bottom: none;
	}
	.admin-table tr:hover td {
		background: var(--border-muted);
	}

	.log-row {
		cursor: pointer;
		transition: background 0.15s;
	}
	.log-row.unread td {
		background: var(--surface);
	}
	.log-row.resolved {
		opacity: 0.5;
	}
	.log-row.resolved td {
		text-decoration: line-through;
		text-decoration-color: var(--text-muted);
	}

	.drawer-sections {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.detail-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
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
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-muted);
	}

	.detail-value {
		font-size: 0.85rem;
		color: var(--text-primary);
	}

	.detail-section {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.section-title {
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--accent);
	}

	.copy-small-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.5rem;
		border: none;
		background: transparent;
		color: var(--text-muted);
		font-size: 0.7rem;
		cursor: pointer;
		border-radius: 6px;
		transition: all 0.2s;
	}

	.copy-small-btn:hover {
		background: var(--border-muted);
		color: var(--text-primary);
	}

	.related-log-btn {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		background: var(--surface);
		border: 1px solid var(--border);
		text-align: left;
		transition: all 0.2s;
	}

	.related-log-btn:hover {
		background: var(--border-muted);
		border-color: var(--border);
	}
</style>
