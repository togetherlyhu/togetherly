<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import type { PageData, ActionData } from './$types';
	import { Trash2, Pencil } from 'lucide-svelte';
	import { formatBudget } from '$lib/utils/currency';

	let { data, form }: { data: PageData; form: ActionData } = $props();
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
	<a href="/admin/dates" class="text-sm text-ink-400 hover:text-ink-600">← Vissza a listához</a>

	<h1 class="font-serif text-3xl text-ink-900">{data.date.title ?? 'Randi'}</h1>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Részletek</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between">
					<dt class="text-ink-400">Státusz</dt>
					<dd class="text-ink-900">{statusLabels[data.date.status] ?? data.date.status}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Pár</dt>
					<dd class="text-ink-900">
						<a href="/admin/couples/{data.date.coupleId}" class="hover:text-blush-600"
							>{data.coupleName ?? '—'}</a
						>
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Létrehozta</dt>
					<dd class="text-ink-900">
						<a href="/admin/participants/{data.date.createdBy}" class="hover:text-blush-600"
							>{data.creatorName ?? '—'}</a
						>
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Dátum</dt>
					<dd class="text-ink-900">{data.date.preferredDate}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Típus</dt>
					<dd class="text-ink-900">{data.date.dateTypeCustom ?? data.date.dateType}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Keret</dt>
					<dd class="text-ink-900">{formatBudget(data.date.budget, data.date.budgetCurrency)}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Létrehozva</dt>
					<dd class="text-ink-900">
						{data.date.createdAt ? new Date(data.date.createdAt).toLocaleDateString('hu-HU') : '—'}
					</dd>
				</div>
			</dl>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Műveletek</h2>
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
			<h2 class="mb-3 font-serif text-xl text-ink-900">Emlékek ({data.memories.length})</h2>
			<div class="space-y-2">
				{#each data.memories as m}
					<a
						href="/admin/memories/{m.id}"
						class="block rounded-lg bg-blush-50 px-3 py-2 text-sm transition-colors hover:bg-blush-100"
					>
						{#if m.rating}
							<span class="mr-2 text-amber-500"
								>{'★'.repeat(m.rating)}{'☆'.repeat(5 - m.rating)}</span
							>
						{/if}
						{#if m.favoriteMoment}
							<p class="text-ink-900"><strong>Kedvenc pillanat:</strong> {m.favoriteMoment}</p>
						{/if}
						{#if m.notes}
							<p class="text-ink-600 italic">{m.notes}</p>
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
