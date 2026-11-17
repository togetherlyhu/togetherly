<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import { consumeToast } from '$lib/utils/toast';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	onMount(() => {
		consumeToast();
	});

	let selectedCoupleId = $state('');
	let overrideValues = $state<Record<string, string>>({});

	function loadCoupleSettings(coupleId: string) {
		selectedCoupleId = coupleId;
		const couple = data.couples.find((c) => c.id === coupleId);
		const settings = (couple?.settings as Record<string, unknown> | null) ?? {};
		overrideValues = {
			maxMemoriesPerDate: String(settings.maxMemoriesPerDate ?? ''),
			maintenanceMode: String(settings.maintenanceMode ?? '')
		};
	}
</script>

<svelte:head>
	<title>Beállítások — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Beállítások</h1>

	<!-- App-wide settings -->
	<AnimatedCard>
		<h2 class="mb-4 font-serif text-xl text-text-primary">Alkalmazás beállításai</h2>

		<form
			method="POST"
			action="?/updateSettings"
			use:enhance={() => {
				return async ({ update }) => {
					await update();
					consumeToast();
				};
			}}
			class="space-y-4"
		>
			<div class="field">
				<label for="appName" class="label">Alkalmazás neve</label>
				<input
					type="text"
					id="appName"
					name="appName"
					value={data.settings.appName}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="baseUrl" class="label">Alap URL</label>
				<input
					type="text"
					id="baseUrl"
					name="baseUrl"
					value={data.settings.baseUrl}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="maxMemories" class="label">Max emlékek randinként (0 = korlátlan)</label>
				<input
					type="number"
					id="maxMemories"
					name="maxMemoriesPerDate"
					value={data.settings.maxMemoriesPerDate}
					min="0"
					class="input"
				/>
			</div>

			<div class="field">
				<label class="label flex items-center gap-2">
					<input
						type="checkbox"
						name="maintenanceMode"
						value="true"
						checked={data.settings.maintenanceMode}
						class="h-4 w-4 rounded border-border-subtle text-status-planned focus:ring-blush-500"
					/>
					Karbantartási mód
				</label>
				<p class="mt-1 text-xs text-text-muted">
					Bekapcsolva csak az adminok tudnak bejelentkezni.
				</p>
			</div>

			<div class="field">
				<label class="label flex items-center gap-2">
					<input
						type="checkbox"
						name="plusEnabled"
						value="true"
						checked={data.settings.plusEnabled}
						class="h-4 w-4 rounded border-border-subtle text-status-planned focus:ring-blush-500"
					/>
					Togetherly Plus engedélyezve
				</label>
				<p class="mt-1 text-xs text-text-muted">
					Kikapcsolva a Plus csomag és számlázás elrejtésre kerül az oldalon.
				</p>
			</div>

			<div class="field">
				<label class="label flex items-center gap-2">
					<input
						type="checkbox"
						name="registrationPaused"
						value="true"
						checked={data.settings.registrationPaused}
						class="h-4 w-4 rounded border-border-subtle text-status-planned focus:ring-blush-500"
					/>
					Regisztrációk szüneteltetése
				</label>
				<p class="mt-1 text-xs text-text-muted">
					Bekapcsolva csak a meglévő felhasználók tudnak bejelentkezni; az új regisztrációk le
					vannak tiltva.
				</p>
			</div>

			<AnimatedButton type="submit" size="sm">Beállítások mentése</AnimatedButton>
		</form>
	</AnimatedCard>

	<!-- Per-couple overrides -->
	<AnimatedCard>
		<h2 class="mb-4 font-serif text-xl text-text-primary">Pár-specifikus felülírások</h2>

		<div class="mb-4">
			<label for="coupleSelect" class="label">Válassz párt</label>
			<select
				id="coupleSelect"
				class="input"
				onchange={(e) => loadCoupleSettings((e.target as HTMLSelectElement).value)}
			>
				<option value="">— Válassz —</option>
				{#each data.couples as c (c.id)}
					<option value={c.id}>{c.displayName || c.name || c.id} ({c.participantNames})</option>
				{/each}
			</select>
		</div>

		{#if selectedCoupleId}
			<form method="POST" action="?/updateCoupleOverride" use:enhance class="space-y-4">
				<input type="hidden" name="coupleId" value={selectedCoupleId} />

				<div class="field">
					<label for="overrideMaxMemories" class="label">Max emlékek (üres = alapértelmezés)</label>
					<input type="hidden" name="key" value="maxMemoriesPerDate" />
					<input
						type="number"
						id="overrideMaxMemories"
						name="value"
						value={overrideValues.maxMemoriesPerDate ?? ''}
						min="0"
						placeholder="Alapértelmezés: {data.settings.maxMemoriesPerDate}"
						class="input"
					/>
				</div>

				<AnimatedButton type="submit" size="sm">Felülírás mentése</AnimatedButton>
			</form>
		{/if}
	</AnimatedCard>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}
	.label {
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--text-secondary);
	}
	.input {
		width: 100%;
		max-width: 400px;
		padding: 0.5rem 0.75rem;
		border-radius: 12px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.9rem;
		color: var(--text-primary);
		outline: none;
		transition: border-color 0.2s;
	}
	.input:focus {
		border-color: var(--accent);
	}
</style>
