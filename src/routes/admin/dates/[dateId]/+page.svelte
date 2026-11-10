<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import type { PageData } from './$types';
	import { Trash2, Pencil } from 'lucide-svelte';
	import { formatBudget } from '$lib/utils/currency';

	let { data }: { data: PageData } = $props();
	let showDeleteDialog = $state(false);
	let showDeleteDialogConfirm = $state(false);

	const statusLabels: Record<string, string> = {
		idea: 'Ötlet',
		planned: 'Tervezve',
		completed: 'Megvalósítva',
		cancelled: 'Lemondva'
	};
</script>

<svelte:head>
	<title>{data.date.title ?? 'Randi'} — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/dates" class="text-sm text-text-muted hover:text-text-secondary"
		>← Vissza a listához</a
	>

	<h1 class="font-serif text-3xl text-text-primary">{data.date.title ?? 'Randi'}</h1>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Részletek</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between">
					<dt class="text-text-muted">Státusz</dt>
					<dd class="text-text-primary">{statusLabels[data.date.status] ?? data.date.status}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Pár</dt>
					<dd class="text-text-primary">
						<a href="/admin/couples/{data.date.coupleId}" class="hover:text-status-planned"
							>{data.coupleName ?? '—'}</a
						>
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Létrehozta</dt>
					<dd class="text-text-primary">
						<a href="/admin/participants/{data.date.createdBy}" class="hover:text-status-planned"
							>{data.creatorName ?? '—'}</a
						>
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Dátum</dt>
					<dd class="text-text-primary">{data.date.preferredDate}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Típus</dt>
					<dd class="text-text-primary">{data.date.dateTypeCustom ?? data.date.dateType}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Keret</dt>
					<dd class="text-text-primary">
						{formatBudget(data.date.budget, data.date.budgetCurrency)}
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Létrehozva</dt>
					<dd class="text-text-primary">
						{data.date.createdAt ? new Date(data.date.createdAt).toLocaleDateString('hu-HU') : '—'}
					</dd>
				</div>
			</dl>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Műveletek</h2>
			<div class="flex flex-col gap-3">
				<AnimatedButton href="/admin/dates/{data.date.id}/edit" variant="secondary" size="sm">
					<Pencil class="h-4 w-4" />
					Randi szerkesztése
				</AnimatedButton>
				<AnimatedButton variant="danger" size="sm" onclick={() => (showDeleteDialog = true)}>
					<Trash2 class="h-4 w-4" />
					Randi törlése
				</AnimatedButton>
			</div>
		</AnimatedCard>
	</div>

	{#if data.memories.length > 0}
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Emlékek ({data.memories.length})</h2>
			<div class="space-y-2">
				{#each data.memories as m (m.id)}
					<a
						href="/admin/memories/{m.id}"
						class="block rounded-lg bg-surface-2 px-3 py-2 text-sm transition-colors hover:bg-blush-100"
					>
						{#if m.rating}
							<span class="mr-2 text-amber-500"
								>{'★'.repeat(m.rating)}{'☆'.repeat(5 - m.rating)}</span
							>
						{/if}
						{#if m.favoriteMoment}
							<p class="text-text-primary"><strong>Kedvenc pillanat:</strong> {m.favoriteMoment}</p>
						{/if}
						{#if m.notes}
							<p class="text-text-secondary italic">{m.notes}</p>
						{/if}
					</a>
				{/each}
			</div>
		</AnimatedCard>
	{/if}
</div>

<Dialog
	open={showDeleteDialog}
	title="Randi törlése"
	description="Ez a randi és az összes hozzá tartozó emlék törlésre kerül. Biztosan folytatod?"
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
	description="Véglegesen törlöd ezt a randit és minden emléket? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialogConfirm = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialogConfirm = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteDate" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>
