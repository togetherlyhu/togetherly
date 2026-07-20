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
</script>

<svelte:head>
	<title>{data.participant.name} — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/participants" class="text-sm text-ink-400 hover:text-ink-600"
		>← Vissza a listához</a
	>

	<h1 class="font-serif text-3xl text-ink-900">{data.participant.name}</h1>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Adatok</h2>
			<dl class="space-y-2 text-sm">
				<div class="flex justify-between">
					<dt class="text-ink-400">Email</dt>
					<dd class="text-ink-900">{data.participant.email}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Pár</dt>
					<dd class="text-ink-900">{data.coupleName ?? '—'}</dd>
				</div>
				<div class="flex justify-between">
					<dt class="text-ink-400">Létrehozva</dt>
					<dd class="text-ink-900">
						{data.participant.createdAt
							? new Date(data.participant.createdAt).toLocaleDateString('hu-HU')
							: '—'}
					</dd>
				</div>
			</dl>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Szerep</h2>
			<form method="POST" action="?/updateRole" use:enhance class="flex gap-2">
				<select name="role" class="input flex-1">
					<option value="member" selected={data.participant.role === 'member'}>Tag</option>
					<option value="admin" selected={data.participant.role === 'admin'}>Admin</option>
				</select>
				<AnimatedButton type="submit" size="sm">Mentés</AnimatedButton>
			</form>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Munkamenetek ({data.sessions.length})</h2>
			{#if data.sessions.length === 0}
				<p class="text-sm text-ink-400">Nincsenek aktív munkamenetek.</p>
			{:else}
				<div class="space-y-2">
					{#each data.sessions as s (s.id)}
						<div class="flex items-center justify-between rounded-lg bg-blush-50 px-3 py-2 text-sm">
							<span class="text-ink-600">{s.ipAddress ?? '—'}</span>
							<span class="text-xs text-ink-400">
								{s.expiresAt ? new Date(s.expiresAt).toLocaleDateString('hu-HU') : '—'}
							</span>
						</div>
					{/each}
				</div>
			{/if}
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Törlés</h2>
			<p class="mb-3 text-sm text-ink-400">
				A felhasználó és a teljes párja törlésre kerül: minden randi, emlék és adat
				visszavonhatatlanul eltűnik.
			</p>
			<AnimatedButton variant="danger" size="sm" onclick={() => (showDeleteDialog = true)}>
				<Trash2 class="h-4 w-4" />
				Felhasználó törlése
			</AnimatedButton>
		</AnimatedCard>
	</div>
</div>

<Dialog
	open={showDeleteDialog}
	title="Felhasználó törlése"
	description="Ez a felhasználó és az összes hozzá tartozó adat törlésre kerül. Biztosan folytatod?"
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
	description="Véglegesen törlöd ezt a felhasználót és a teljes párját? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialogConfirm = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialogConfirm = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteParticipant" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>

<style>
	.input {
		padding: 0.5rem 0.75rem;
		border-radius: 12px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.875rem;
		color: var(--text-primary);
		outline: none;
		transition: border-color 0.2s;
	}
	.input:focus {
		border-color: var(--accent);
	}
	select.input {
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23999' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 1rem center;
		padding-right: 2.5rem;
	}
</style>
