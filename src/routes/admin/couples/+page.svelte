<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	// svelte-ignore state_referenced_locally
	let searchValue = $state(data.filters.search ?? '');

	function handleSearch() {
		const url = new URL($page.url);
		if (searchValue) url.searchParams.set('search', searchValue);
		else url.searchParams.delete('search');
		url.searchParams.delete('page');
		goto(url.toString());
	}

	function goPage(p: number) {
		const url = new URL($page.url);
		url.searchParams.set('page', String(p));
		goto(url.toString());
	}
</script>

<svelte:head>
	<title>Párok — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Párok</h1>

	<AnimatedCard>
		<div class="flex items-center gap-3">
			<div class="min-w-[200px] flex-1">
				<SearchInput
					bind:value={searchValue}
					onsearch={handleSearch}
					placeholder="Pár keresése..."
				/>
			</div>
		</div>
	</AnimatedCard>

	{#if data.couples.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek regisztrált párok.</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Név</th>
						<th>Felhasználók</th>
						<th>Randik</th>
						<th>Létrehozva</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.couples as couple (couple.id)}
						<tr>
							<td class="font-medium text-text-primary">
								{couple.displayName || couple.name || '—'}
							</td>
							<td>{couple.participantCount}</td>
							<td>{couple.dateCount}</td>
							<td class="text-text-muted">
								{couple.createdAt ? new Date(couple.createdAt).toLocaleDateString('hu-HU') : '—'}
							</td>
							<td>
								<a href="/admin/couples/{couple.id}" class="text-status-planned hover:underline"
									>Részletek</a
								>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		{#if data.pagination.totalPages > 1}
			<div class="flex items-center justify-between text-sm text-text-muted">
				<span
					>{data.pagination.total} pár · {data.pagination.page}. oldal / {data.pagination
						.totalPages}</span
				>
				<div class="flex gap-2">
					<button
						class="rounded-lg border border-border-subtle px-3 py-1.5 disabled:opacity-50"
						disabled={data.pagination.page <= 1}
						onclick={() => goPage(data.pagination.page - 1)}>Előző</button
					>
					<button
						class="rounded-lg border border-border-subtle px-3 py-1.5 disabled:opacity-50"
						disabled={data.pagination.page >= data.pagination.totalPages}
						onclick={() => goPage(data.pagination.page + 1)}>Következő</button
					>
				</div>
			</div>
		{/if}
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
