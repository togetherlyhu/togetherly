<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import type { PageData } from './$types';
	import { Trash2 } from 'lucide-svelte';

	let { data }: { data: PageData } = $props();
	let showDeleteDialog = $state(false);
	let showDeleteDialogConfirm = $state(false);
	let hoveredRating = $state(0);

	let selectedRating = $derived(data.memory.rating ?? 0);

	const ratingOptions = [1, 2, 3, 4, 5];
</script>

<svelte:head>
	<title>Emlék — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/memories" class="text-sm text-text-muted hover:text-text-secondary"
		>← Vissza a listához</a
	>

	<h1 class="font-serif text-3xl text-text-primary">Emlék szerkesztése</h1>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Részletek</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between">
					<dt class="text-text-muted">Randi</dt>
					<dd class="text-text-primary">
						{#if data.dateId}
							<a href="/admin/dates/{data.dateId}" class="hover:text-status-planned"
								>{data.dateTitle ?? '—'}</a
							>
						{:else}
							{data.dateTitle ?? '—'}
						{/if}
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Pár</dt>
					<dd class="text-text-primary">
						{#if data.coupleId}
							<a href="/admin/couples/{data.coupleId}" class="hover:text-status-planned"
								>{data.coupleName ?? '—'}</a
							>
						{:else}
							{data.coupleName ?? '—'}
						{/if}
					</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-text-muted">Értékelés</dt>
					<dd class="text-text-primary">
						{#if data.memory.rating}
							<span class="text-amber-500"
								>{'★'.repeat(data.memory.rating)}{'☆'.repeat(5 - data.memory.rating)}</span
							>
						{:else}
							—
						{/if}
					</dd>
				</div>
				{#if data.memory.favoriteMoment}
					<div class="flex justify-between">
						<dt class="text-text-muted">Kedvenc pillanat</dt>
						<dd class="text-text-primary">{data.memory.favoriteMoment}</dd>
					</div>
				{/if}
				{#if data.memory.notes}
					<div class="flex justify-between">
						<dt class="text-text-muted">Jegyzet</dt>
						<dd class="text-text-primary">{data.memory.notes}</dd>
					</div>
				{/if}
				<div class="flex justify-between">
					<dt class="text-text-muted">Létrehozva</dt>
					<dd class="text-text-primary">
						{data.memory.createdAt
							? new Date(data.memory.createdAt).toLocaleDateString('hu-HU')
							: '—'}
					</dd>
				</div>
			</dl>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Szerkesztés</h2>
			<form method="POST" action="?/update" use:enhance class="space-y-4">
				<div>
					<label for="rating" class="mb-1 block text-sm text-text-muted">Értékelés</label>
					<div
						class="flex gap-1"
						role="group"
						onmouseleave={() => {
							hoveredRating = 0;
						}}
					>
						{#each ratingOptions as r (r)}
							<button
								type="button"
								onclick={() => {
									selectedRating = r;
								}}
								onmouseenter={() => {
									hoveredRating = r;
								}}
								class="star-btn text-xl transition-all duration-150 {hoveredRating >= r
									? 'star-hover'
									: selectedRating >= r
										? 'star-active'
										: 'star-inactive'}"
							>
								{#if (hoveredRating || selectedRating) >= r}★{:else}☆{/if}
							</button>
						{/each}
					</div>
					<input type="hidden" name="rating" value={selectedRating || ''} />
				</div>

				<div>
					<label for="favoriteMoment" class="mb-1 block text-sm text-text-muted"
						>Kedvenc pillanat</label
					>
					<input
						id="favoriteMoment"
						name="favoriteMoment"
						type="text"
						required
						value={data.memory.favoriteMoment ?? ''}
						class="w-full rounded-xl border border-border-subtle bg-surface-1 px-4 py-2 text-sm text-text-primary outline-none focus:border-status-planned"
					/>
				</div>

				<div>
					<label for="notes" class="mb-1 block text-sm text-text-muted">Jegyzet</label>
					<textarea
						id="notes"
						name="notes"
						rows="4"
						class="w-full resize-none rounded-xl border border-border-subtle bg-surface-1 px-4 py-2 text-sm text-text-primary outline-none focus:border-status-planned"
						>{data.memory.notes ?? ''}</textarea
					>
				</div>

				<AnimatedButton type="submit" size="sm">Mentés</AnimatedButton>
			</form>
		</AnimatedCard>
	</div>

	{#if data.photos.length > 0}
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Fotók ({data.photos.length})</h2>
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
				{#each data.photos as photo (photo.id)}
					<div class="aspect-square overflow-hidden rounded-xl bg-surface-2">
						<img src={photo.storageUrl} alt={photo.alt ?? ''} class="h-full w-full object-cover" />
					</div>
				{/each}
			</div>
		</AnimatedCard>
	{/if}

	<AnimatedCard>
		<h2 class="mb-3 font-serif text-xl text-text-primary">Törlés</h2>
		<p class="mb-3 text-sm text-text-muted">Az emlék törlése visszavonhatatlan.</p>
		<AnimatedButton variant="danger" size="sm" onclick={() => (showDeleteDialog = true)}>
			<Trash2 class="h-4 w-4" />
			Emlék törlése
		</AnimatedButton>
	</AnimatedCard>
</div>

<Dialog
	open={showDeleteDialog}
	title="Emlék törlése"
	description="Biztosan törlöd ezt az emléket? Ez a művelet nem vonható vissza."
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
	description="Véglegesen törlöd ezt az emléket? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialogConfirm = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialogConfirm = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteMemory" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>

<style>
	.star-btn {
		cursor: pointer;
		padding: 0;
		border: none;
		background: none;
		line-height: 1;
	}

	.star-active {
		color: #f59e0b;
	}

	.star-inactive {
		color: #d1d5db;
	}

	.star-hover {
		color: #d97706;
		transform: scale(1.2);
	}
</style>
