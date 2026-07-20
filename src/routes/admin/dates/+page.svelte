<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusColors: Record<string, string> = {
		idea: 'bg-purple-100 text-purple-700',
		planned: 'bg-blue-100 text-blue-700',
		completed: 'bg-green-100 text-green-700',
		cancelled: 'bg-red-100 text-red-700'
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
	<h1 class="font-serif text-3xl text-ink-900">Randik</h1>

	{#if data.dates.length === 0}
		<AnimatedCard>
			<p class="text-center text-ink-400">Még nincsenek randik.</p>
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
							<td class="font-medium text-ink-900">{d.title ?? 'Randi'}</td>
							<td>
								<span
									class="inline-block rounded-full px-2 py-0.5 text-xs font-medium {statusColors[
										d.status
									] ?? 'bg-mist-100 text-ink-600'}"
								>
									{statusLabels[d.status] ?? d.status}
								</span>
							</td>
							<td class="text-ink-400">{d.coupleName ?? '—'}</td>
							<td class="text-ink-400">{d.creatorName ?? '—'}</td>
							<td class="text-ink-400">{d.preferredDate}</td>
							<td>
								<a href="/admin/dates/{d.id}" class="text-blush-600 hover:underline">Részletek</a>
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
