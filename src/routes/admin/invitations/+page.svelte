<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	function statusVariant(status: string) {
		switch (status) {
			case 'used':
				return 'success' as const;
			case 'expired':
				return 'error' as const;
			default:
				return 'info' as const;
		}
	}
</script>

<svelte:head>
	<title>Meghívók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Meghívók</h1>

	{#if data.invitations.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek meghívók.</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Email / felhasználó</th>
						<th>Státusz</th>
						<th>Lejárat</th>
						<th>Létrehozva</th>
					</tr>
				</thead>
				<tbody>
					{#each data.invitations as invitation (invitation.id)}
						<tr>
							<td>
								<div class="font-medium text-text-primary">
									{invitation.participantName || invitation.email || '—'}
								</div>
								{#if invitation.email}
									<div class="text-xs text-text-muted">{invitation.email}</div>
								{/if}
							</td>
							<td>
								<Badge variant={statusVariant(invitation.status)} label={invitation.status} />
							</td>
							<td class="text-text-muted">
								{new Date(invitation.expiresAt).toLocaleString('hu-HU')}
							</td>
							<td class="text-text-muted">
								{new Date(invitation.createdAt).toLocaleString('hu-HU')}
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
		background: var(--surface-1);
		border-radius: 16px;
		border: 1px solid var(--border-subtle);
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
		color: var(--text-muted);
		background: var(--surface-2);
		border-bottom: 1px solid var(--border-subtle);
	}
	.admin-table td {
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--border-subtle);
		color: var(--text-secondary);
	}
	.admin-table tr:last-child td {
		border-bottom: none;
	}
	.admin-table tr:hover td {
		background: var(--border-muted);
	}
</style>
