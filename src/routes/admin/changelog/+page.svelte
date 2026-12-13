<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import FilterDropdown from '$lib/components/ui/FilterDropdown.svelte';
	import VersionBadge from '$lib/components/changelog/VersionBadge.svelte';
	import CategoryBadge from '$lib/components/changelog/CategoryBadge.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { Plus, Pencil, Eye, ArrowDown } from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.search ?? '');
	// eslint-disable-next-line svelte/no-unnecessary-state-wrap
	let selectedIds = $state(new SvelteSet<string>());
	let lastFormResult: typeof form | undefined;
	let showBulkActions = $derived(selectedIds.size > 0);

	const categoryOptions = [
		{ value: 'feature', label: 'Jellemző' },
		{ value: 'improvement', label: 'Fejlesztés' },
		{ value: 'fix', label: 'Javítás' },
		{ value: 'security', label: 'Biztonság' },
		{ value: 'performance', label: 'Teljesítmény' },
		{ value: 'ui', label: 'Felület' },
		{ value: 'mobile', label: 'Mobil' },
		{ value: 'infrastructure', label: 'Infrastruktúra' }
	];

	const statusOptions = [
		{ value: 'published', label: 'Publikus' },
		{ value: 'draft', label: 'Piszkozat' }
	];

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

	function toggleSelect(id: string) {
		if (selectedIds.has(id)) {
			selectedIds.delete(id);
			selectedIds = new SvelteSet(selectedIds);
		} else {
			selectedIds.add(id);
			selectedIds = new SvelteSet(selectedIds);
		}
	}

	function toggleSelectAll() {
		if (selectedIds.size === data.entries.length) {
			selectedIds = new SvelteSet();
		} else {
			selectedIds = new SvelteSet(data.entries.map((e) => e.id));
		}
	}

	function loadMore() {
		if (data.nextCursor) {
			const url = new URL($page.url);
			url.searchParams.set('cursor', data.nextCursor);
			goto(url.toString());
		}
	}

	function formatDate(date: Date | null): string {
		if (!date) return '—';
		return new Date(date).toLocaleDateString('hu-HU');
	}

	$effect(() => {
		if (!form || form === lastFormResult) return;
		lastFormResult = form;
		if (form.error) {
			toastStore.error(form.error);
			return;
		}
		if (!form.success) return;
		selectedIds = new SvelteSet();
		toastStore.success('A kijelölt naplóbejegyzések frissültek.');
		void invalidateAll().catch(() =>
			toastStore.error('Nem sikerült frissíteni a naplóbejegyzéseket.')
		);
	});
</script>

<svelte:head>
	<title>Változásnapló — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="font-serif text-3xl text-text-primary">Változásnapló</h1>
		<AnimatedButton href="/admin/changelog/new" size="sm">
			<Plus class="h-4 w-4" />
			Új bejegyzés
		</AnimatedButton>
	</div>

	<AnimatedCard>
		<div class="filters-bar">
			<div class="search-area">
				<SearchInput
					bind:value={searchValue}
					onsearch={handleSearch}
					placeholder="Keresés cím vagy verzió szerint..."
				/>
			</div>
			<div class="filter-group">
				<FilterDropdown
					value={data.filters.category ?? ''}
					label="Kategória"
					options={categoryOptions}
					onchange={(val) => updateFilters('category', val)}
				/>
				<FilterDropdown
					value={data.filters.status ?? ''}
					label="Státusz"
					options={statusOptions}
					onchange={(val) => updateFilters('status', val)}
				/>
			</div>
		</div>
	</AnimatedCard>

	{#if showBulkActions}
		<div class="bulk-actions-bar">
			<span class="text-sm text-text-secondary">{selectedIds.size} kiválasztva</span>
			<div class="flex gap-2">
				<form method="POST" action="?/bulkPublish" use:enhance class="contents">
					<input type="hidden" name="ids" value={Array.from(selectedIds).join(',')} />
					<AnimatedButton type="submit" variant="secondary" size="sm">Publikálás</AnimatedButton>
				</form>
				<form method="POST" action="?/bulkDelete" use:enhance class="contents">
					<input type="hidden" name="ids" value={Array.from(selectedIds).join(',')} />
					<AnimatedButton type="submit" variant="danger" size="sm">Törlés</AnimatedButton>
				</form>
			</div>
		</div>
	{/if}

	{#if data.entries.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek naplóbejegyzések.</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th class="w-10">
							<input
								type="checkbox"
								checked={selectedIds.size === data.entries.length && data.entries.length > 0}
								onchange={toggleSelectAll}
								class="accent-status-planned"
							/>
						</th>
						<th>Verzió</th>
						<th>Cím</th>
						<th>Kategória</th>
						<th>Státusz</th>
						<th>Megjelenítve</th>
						<th>Létrehozta</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.entries as entry (entry.id)}
						<tr>
							<td>
								<input
									type="checkbox"
									checked={selectedIds.has(entry.id)}
									onchange={() => toggleSelect(entry.id)}
									class="accent-status-planned"
								/>
							</td>
							<td>
								<VersionBadge version={entry.version} size="sm" />
							</td>
							<td>
								<div class="flex flex-col">
									<span class="font-medium text-text-primary">{entry.title}</span>
									{#if entry.shortDescription}
										<span class="max-w-xs truncate text-xs text-text-muted"
											>{entry.shortDescription}</span
										>
									{/if}
								</div>
							</td>
							<td>
								<CategoryBadge category={entry.category} icon={entry.icon} size="sm" />
							</td>
							<td>
								{#if entry.status === 'published'}
									<span
										class="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700"
									>
										Publikus
									</span>
								{:else}
									<span
										class="inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600"
									>
										Piszkozat
									</span>
								{/if}
							</td>
							<td class="whitespace-nowrap text-xs text-text-muted">
								{formatDate(entry.publishedAt)}
							</td>
							<td class="text-xs text-text-muted">
								{entry.creatorName ?? '—'}
							</td>
							<td>
								<div class="flex items-center gap-1">
									{#if entry.status === 'published'}
										<a
											href="/changelog/{entry.id}"
											target="_blank"
											class="rounded-full p-1.5 text-text-muted transition-colors hover:bg-blue-50 hover:text-blue-600"
											aria-label="Megtekintés"
										>
											<Eye class="h-4 w-4" />
										</a>
									{/if}
									<a
										href="/admin/changelog/{entry.id}"
										class="rounded-full p-1.5 text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned"
										aria-label="Szerkesztés"
									>
										<Pencil class="h-4 w-4" />
									</a>
								</div>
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

	.bulk-actions-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem 1rem;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		border-radius: 12px;
	}
</style>
