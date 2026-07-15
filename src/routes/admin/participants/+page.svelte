<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Felhasználók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-ink-900">Felhasználók</h1>

	{#if data.participants.length === 0}
		<AnimatedCard>
			<p class="text-center text-ink-400">Még nincsenek regisztrált felhasználók.</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Név</th>
						<th>Email</th>
						<th>Szerep</th>
						<th>Pár</th>
						<th>Létrehozva</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.participants as p}
						<tr>
							<td class="font-medium text-ink-900">{p.name}</td>
							<td>{p.email}</td>
							<td>
								<span class="role-badge" class:admin={p.role === 'admin'}>
									{p.role}
								</span>
							</td>
							<td class="text-ink-400">{p.coupleName ?? '—'}</td>
							<td class="text-ink-400">
								{p.createdAt ? new Date(p.createdAt).toLocaleDateString('hu-HU') : '—'}
							</td>
							<td>
								<a href="/admin/participants/{p.id}" class="text-blush-600 hover:underline"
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
		background: rgba(255, 255, 255, 0.85);
		backdrop-filter: blur(12px);
		border-radius: 16px;
		border: 1px solid var(--color-blush-100);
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
		color: var(--color-rosegold-500);
		background: var(--color-blush-50);
		border-bottom: 1px solid var(--color-blush-100);
	}
	.admin-table td {
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--color-blush-100);
		color: var(--color-ink-600);
	}
	.admin-table tr:last-child td {
		border-bottom: none;
	}
	.admin-table tr:hover td {
		background: var(--color-blush-50);
	}
	.role-badge {
		display: inline-block;
		padding: 0.15rem 0.5rem;
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
		background: var(--color-mist-100);
		color: var(--color-ink-600);
	}
	.role-badge.admin {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
	}
</style>
