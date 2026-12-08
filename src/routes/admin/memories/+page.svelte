<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import SearchInput from '$lib/components/ui/SearchInput.svelte';
	import type { PageData } from './$types';
	import { Pencil, Trash2 } from 'lucide-svelte';

	let { data }: { data: PageData } = $props();
	let showDeleteDialog = $state(false);
	let showDeleteDialogConfirm = $state(false);
	let memoryToDelete = $state<string | null>(null);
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
</script>

<svelte:head>
	<title>Emlékek — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Emlékek</h1>

	<AnimatedCard>
		<div class="flex flex-wrap items-center gap-3">
			<SearchInput
				bind:value={searchValue}
				onsearch={handleSearch}
				placeholder="Keresés (randi, pár, UUID...)"
			/>
		</div>
	</AnimatedCard>

	{#if data.memories.length === 0}
		<AnimatedCard>
			<p class="text-center text-text-muted">
				{data.filters.q ? 'Nincs találat a keresésre.' : 'Még nincsenek emlékek.'}
			</p>
		</AnimatedCard>
	{:else}
		<div class="overflow-x-auto">
			<table class="admin-table">
				<thead>
					<tr>
						<th>Randi</th>
						<th>Pár</th>
						<th>Értékelés</th>
						<th>Létrehozva</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.memories as m (m.id)}
						<tr>
							<td>
								<a
									href="/admin/memories/{m.id}"
									class="font-medium text-text-primary hover:text-status-planned"
								>
									{m.dateTitle ?? '—'}
								</a>
							</td>
							<td class="text-text-muted">{m.coupleName ?? '—'}</td>
							<td>
								{#if m.rating}
									<span class="text-amber-500"
										>{'★'.repeat(m.rating)}{'☆'.repeat(5 - m.rating)}</span
									>
								{:else}
									<span class="text-text-muted">—</span>
								{/if}
							</td>
							<td class="text-text-muted">
								{m.createdAt ? new Date(m.createdAt).toLocaleDateString('hu-HU') : '—'}
							</td>
							<td class="text-right">
								<a
									href="/admin/memories/{m.id}"
									class="inline-flex rounded-full p-1.5 text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned"
									aria-label="Szerkesztés"
								>
									<Pencil class="h-4 w-4" />
								</a>
								<button
									aria-label="Törlés"
									class="rounded-full p-1.5 text-text-muted transition-colors hover:bg-status-cancelled-muted hover:text-status-cancelled"
									onclick={() => {
										memoryToDelete = m.id;
										showDeleteDialog = true;
									}}
								>
									<Trash2 class="h-4 w-4" />
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>

<Dialog
	open={showDeleteDialog}
	title="Emlék törlése"
	description="Biztosan törlöd ezt az emléket? Ez a művelet nem vonható vissza."
	onClose={() => {
		showDeleteDialog = false;
		memoryToDelete = null;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				showDeleteDialog = false;
				memoryToDelete = null;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<AnimatedButton
			variant="danger"
			fullWidth
			onclick={() => {
				showDeleteDialog = false;
				showDeleteDialogConfirm = true;
			}}
		>
			Törlés
		</AnimatedButton>
	</div>
</Dialog>

<Dialog
	open={showDeleteDialogConfirm}
	title="Végleges törlés"
	description="Véglegesen törlöd ezt az emléket? Ez a művelet nem vonható vissza."
	onClose={() => {
		showDeleteDialogConfirm = false;
		memoryToDelete = null;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				showDeleteDialogConfirm = false;
				memoryToDelete = null;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteMemory" use:enhance class="contents">
			<input type="hidden" name="memoryId" value={memoryToDelete} />
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>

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
