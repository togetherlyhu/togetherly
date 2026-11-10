<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { getRoleLabel, isStaffRole } from '$lib/shared/roles';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Felhasználók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Felhasználók</h1>

	{#if data.participants.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek regisztrált felhasználók.</p>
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
					{#each data.participants as p (p.id)}
						<tr>
							<td class="font-medium text-text-primary">{p.name}</td>
							<td>{p.email}</td>
							<td>
								<span class="role-badge" class:staff={isStaffRole(p.role)}>
									{getRoleLabel(p.role)}
								</span>
							</td>
							<td class="text-text-muted">{p.coupleName ?? '—'}</td>
							<td class="text-text-muted">
								{p.createdAt ? new Date(p.createdAt).toLocaleDateString('hu-HU') : '—'}
							</td>
							<td>
								<a href="/admin/participants/{p.id}" class="text-status-planned hover:underline"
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
	.role-badge {
		display: inline-block;
		padding: 0.15rem 0.5rem;
		border-radius: 6px;
		font-size: 0.75rem;
		font-weight: 500;
		background: var(--border-muted);
		color: var(--text-secondary);
	}
	.role-badge.staff {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
	}
</style>

