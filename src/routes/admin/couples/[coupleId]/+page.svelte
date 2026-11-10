<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import type { PageData } from './$types';
	import { Trash2 } from 'lucide-svelte';

	let { data }: { data: PageData } = $props();
	let showDeleteDialog = $state(false);
	let showDeleteDialogConfirm = $state(false);
</script>

<svelte:head>
	<title>{data.couple.displayName || data.couple.name || 'Pár'} — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title={data.couple.displayName || data.couple.name || 'Névtelen pár'}
		subtitle={data.couple.id}
		backHref="/admin/couples"
		backLabel="Vissza a párokhoz"
	/>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Név szerkesztése</h2>
			<form method="POST" action="?/updateName" use:enhance class="flex gap-2">
				<input
					type="text"
					name="displayName"
					value={data.couple.displayName ?? ''}
					placeholder={data.couple.name ?? 'Adja meg a nevet'}
					maxlength={50}
					class="flex-1 rounded-xl border border-border-subtle bg-surface-1 px-4 py-2 text-sm text-text-primary outline-none focus:border-status-planned"
				/>
				<AnimatedButton type="submit" size="sm">Mentés</AnimatedButton>
			</form>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Törlés</h2>
			<p class="mb-3 text-sm text-text-muted">
				A pár törlése visszavonhatatlanul törli az összes randit, emléket és felhasználót.
			</p>
			<AnimatedButton variant="danger" size="sm" onclick={() => (showDeleteDialog = true)}>
				<Trash2 class="h-4 w-4" />
				Pár törlése
			</AnimatedButton>
		</AnimatedCard>
	</div>

	<AnimatedCard>
		<h2 class="mb-3 font-serif text-xl text-text-primary">
			Felhasználók ({data.participants.length})
		</h2>
		{#if data.participants.length === 0}
			<p class="text-sm text-text-muted">Nincsenek felhasználók.</p>
		{:else}
			<div class="space-y-2">
				{#each data.participants as p (p.id)}
					<a href="/admin/participants/{p.id}" class="admin-link">
						<span class="font-medium text-text-primary">{p.name}</span>
						<span class="text-text-muted">{p.email}</span>
						<span class="text-xs text-text-muted">{p.role}</span>
					</a>
				{/each}
			</div>
		{/if}
	</AnimatedCard>

	<AnimatedCard>
		<h2 class="mb-3 font-serif text-xl text-text-primary">Randik ({data.dates.length})</h2>
		{#if data.dates.length === 0}
			<p class="text-sm text-text-muted">Nincsenek randik.</p>
		{:else}
			<div class="space-y-2">
				{#each data.dates as d (d.id)}
					<a href="/admin/dates/{d.id}" class="admin-link">
						<span class="font-medium text-text-primary">{d.title ?? 'Randi'}</span>
						<span class="text-text-muted">{d.status}</span>
						<span class="text-xs text-text-muted"
							>{d.createdAt ? new Date(d.createdAt).toLocaleDateString('hu-HU') : ''}</span
						>
					</a>
				{/each}
			</div>
		{/if}
	</AnimatedCard>
</div>

<Dialog
	open={showDeleteDialog}
	title="Pár törlése"
	description="Ez a pár és az összes hozzá tartozó adat törlésre kerül: randik, emlékek, felhasználók. Biztosan folytatod?"
	onClose={() => (showDeleteDialog = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialog = false)} fullWidth>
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
	description="Véglegesen törlöd ezt a párt és minden hozzá tartozó adatot? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialogConfirm = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialogConfirm = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteCouple" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>

<style>
	.admin-link {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		text-decoration: none;
		transition: background 0.2s;
	}
	.admin-link:hover {
		background: var(--border-muted);
	}
</style>
