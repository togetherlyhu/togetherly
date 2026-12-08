<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.q ?? '');

	function handleSearch() {
		const url = new URL($page.url);
		const value = searchValue.trim();
		if (value) url.searchParams.set('q', value);
		else url.searchParams.delete('q');
		url.searchParams.delete('couple');
		goto(url.toString(), { replaceState: true, keepFocus: true, noScroll: true });
	}

	const statusColors: Record<string, string> = {
		idea: 'bg-purple-100 text-purple-700',
		planned: 'bg-status-planned-muted text-status-planned',
		completed: 'bg-status-completed-muted text-status-completed',
		cancelled: 'bg-status-cancelled-muted text-status-cancelled'
	};

	const statusLabels: Record<string, string> = {
		idea: 'Ötlet',
		planned: 'Tervezve',
		completed: 'Megvalósítva',
		cancelled: 'Lemondva'
	};
</script>

<svelte:head>
	<title>Randik — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Randik</h1>

	<AnimatedCard>
		<div class="flex flex-wrap items-center gap-3">
			<SearchInput
				bind:value={searchValue}
				onsearch={handleSearch}
				placeholder="Keresés (cím, pár, létrehozó, UUID...)"
			/>
		</div>
	</AnimatedCard>

	{#if data.dates.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">
				{data.filters.q ? 'Nincs találat a keresésre.' : 'Még nincsenek randik.'}
			</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Cím</th>
						<th>Státusz</th>
						<th>Pár</th>
						<th>Létrehozta</th>
						<th>Dátum</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.dates as d (d.id)}
						<tr>
							<td class="font-medium text-text-primary">{d.title ?? 'Randi'}</td>
							<td>
								<span
									class="inline-block rounded-full px-2 py-0.5 text-xs font-medium {statusColors[
										d.status
									] ?? 'bg-surface-2 text-text-secondary'}"
								>
									{statusLabels[d.status] ?? d.status}
								</span>
							</td>
							<td class="text-text-muted">{d.coupleName ?? '—'}</td>
							<td class="text-text-muted">{d.creatorName ?? '—'}</td>
							<td class="text-text-muted">{d.preferredDate}</td>
							<td>
								<a href="/admin/dates/{d.id}" class="text-status-planned hover:underline"
									>Részletek</a
								>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<style>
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
</style>
