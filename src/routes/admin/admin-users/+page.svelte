<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Admin felhasználók — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Admin felhasználók</h1>

	{#if data.admins.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">Még nincsenek admin felhasználók.</p>
		</AnimatedCard>
	{:else}
		<div class="space-y-4">
			{#each data.admins as admin (admin.id)}
				<AnimatedCard>
					<div class="flex flex-wrap items-center justify-between gap-4">
						<div>
							<p class="font-medium text-text-primary">{admin.name || admin.email}</p>
							<p class="text-xs text-text-muted">{admin.email}</p>
							<div class="mt-2 flex flex-wrap gap-2">
								{#each admin.roles as role (role)}
									<Badge variant="info" label={role} />
								{/each}
							</div>
						</div>
						<form method="POST" action="?/assignRole" use:enhance class="flex items-center gap-2">
							<input type="hidden" name="participantId" value={admin.id} />
							<select name="roleName" class="filter-select">
								{#each data.roles as role (role.id)}
									<option value={role.name} selected={admin.roles.includes(role.name)}
										>{role.name}</option
									>
								{/each}
							</select>
							<button
								type="submit"
								class="rounded-lg bg-status-planned px-3 py-1.5 text-sm font-medium text-white"
							>
								Mentés
							</button>
						</form>
					</div>
				</AnimatedCard>
			{/each}
		</div>
	{/if}
</div>

<style>
	.filter-select {
		padding: 0.5rem 0.75rem;
		border-radius: 10px;
		border: 1px solid var(--border-subtle);
		background: var(--surface-1);
		font-size: 0.8rem;
		color: var(--text-primary);
		cursor: pointer;
	}
</style>
