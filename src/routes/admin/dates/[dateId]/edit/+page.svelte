<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import type { PageData } from './$types';
	import {
		DATE_TYPE_OPTIONS,
		MOOD_OPTIONS,
		FOOD_OPTIONS,
		WEATHER_OPTIONS,
		TRAVEL_DISTANCE_OPTIONS,
		DRESS_CODE_OPTIONS,
		TIME_SLOT_OPTIONS,
		describeSurpriseLevel
	} from '$lib/data/questions';
	import { CURRENCY_OPTIONS } from '$lib/utils/currency';

	let { data }: { data: PageData } = $props();
	let loading = $state(false);
	// svelte-ignore state_referenced_locally
	let surpriseLevel = $state(data.date.surpriseLevel);
	// svelte-ignore state_referenced_locally
	let dateType = $state(data.date.dateType);
	// svelte-ignore state_referenced_locally
	let food = $state(data.date.food);
	// svelte-ignore state_referenced_locally
	let budgetCurrency = $state(data.date.budgetCurrency || 'EUR');
</script>

<svelte:head>
	<title>Randi szerkesztése — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/dates/{data.date.id}" class="text-sm text-text-muted hover:text-text-secondary"
		>← Vissza a részletekhez</a
	>

	<h1 class="font-serif text-3xl text-text-primary">Randi szerkesztése</h1>

	<AnimatedCard padding="lg">
		<form
			method="POST"
			action="?/update"
			use:enhance={() => {
				loading = true;
				return async ({ result, update }) => {
					loading = false;
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült frissíteni a randit.'
						);
					} else if (result.type === 'success' || result.type === 'redirect') {
						toastStore.success('A randi módosításai elmentve.');
					}
					await update();
				};
			}}
			class="space-y-5"
		>
			<div class="field">
				<label for="title" class="label">Neve</label>
				<input
					type="text"
					id="title"
					name="title"
					value={data.date.title}
					maxlength={100}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="status" class="label">Státusz</label>
				<select id="status" name="status" class="input">
					<option value="idea" selected={data.date.status === 'idea'}>Ötlet</option>
					<option value="planned" selected={data.date.status === 'planned'}>Tervezve</option>
					<option value="completed" selected={data.date.status === 'completed'}>Megvalósítva</option
					>
					<option value="cancelled" selected={data.date.status === 'cancelled'}>Lemondva</option>
				</select>
			</div>

			<div class="field">
				<label for="dateType" class="label">Milyen randi?</label>
				<select id="dateType" name="dateType" bind:value={dateType} class="input">
					{#each DATE_TYPE_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.dateType === opt.value}
							>{opt.label}</option
						>
					{/each}
				</select>
			</div>

			{#if dateType === 'custom'}
				<div class="field">
					<label for="dateTypeCustom" class="label">Egyedi randi neve</label>
					<input
						type="text"
						id="dateTypeCustom"
						name="dateTypeCustom"
						value={data.date.dateTypeCustom}
						maxlength={100}
						class="input"
					/>
				</div>
			{/if}

			<div class="field">
				<label for="mood" class="label">Hangulat</label>
				<select id="mood" name="mood" class="input">
					{#each MOOD_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.mood === opt.value}>{opt.label}</option>
					{/each}
				</select>
			</div>

			<div class="grid grid-cols-2 gap-4">
				<div class="field">
					<label for="preferredDate" class="label">Dátum</label>
					<input
						type="date"
						id="preferredDate"
						name="preferredDate"
						value={data.date.preferredDate}
						required
						class="input"
					/>
				</div>

				<div class="field">
					<label for="preferredTimeSlot" class="label">Időpont</label>
					<select id="preferredTimeSlot" name="preferredTimeSlot" required class="input">
						{#each TIME_SLOT_OPTIONS as opt (opt.value)}
							<option value={opt.value} selected={data.date.preferredTimeSlot === opt.value}
								>{opt.label}</option
							>
						{/each}
					</select>
				</div>
			</div>

			<div class="field">
				<label for="preferredTimeExact" class="label">Pontos idő</label>
				<input
					type="time"
					id="preferredTimeExact"
					name="preferredTimeExact"
					value={data.date.preferredTimeExact}
					class="input"
				/>
			</div>

			<div class="field">
				<label for="budget" class="label">Költségvetés</label>
				<div class="grid grid-cols-[1fr_auto] gap-2">
					<input
						type="number"
						id="budget"
						name="budget"
						value={data.date.budget}
						min="0"
						max="99999999"
						step="any"
						required
						class="input"
					/>
					<select
						id="budgetCurrency"
						name="budgetCurrency"
						bind:value={budgetCurrency}
						class="input w-auto"
					>
						{#each CURRENCY_OPTIONS as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>
			</div>

			<div class="field">
				<label for="indoorOutdoor" class="label">Helyszín</label>
				<select id="indoorOutdoor" name="indoorOutdoor" class="input">
					<option value="indoor" selected={data.date.indoorOutdoor === 'indoor'}>Fedél alatt</option
					>
					<option value="outdoor" selected={data.date.indoorOutdoor === 'outdoor'}>Szabadban</option
					>
				</select>
			</div>

			<div class="field">
				<label for="food" class="label">Étel</label>
				<select id="food" name="food" bind:value={food} class="input">
					{#each FOOD_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.food === opt.value}>{opt.label}</option>
					{/each}
				</select>
			</div>

			{#if food === 'custom'}
				<div class="field">
					<label for="foodCustom" class="label">Egyedi kívánság</label>
					<input
						type="text"
						id="foodCustom"
						name="foodCustom"
						value={data.date.foodCustom}
						maxlength={100}
						class="input"
					/>
				</div>
			{/if}

			<div class="field">
				<label for="weather" class="label">Időjárás</label>
				<select id="weather" name="weather" class="input">
					{#each WEATHER_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.weather === opt.value}>{opt.label}</option
						>
					{/each}
				</select>
			</div>

			<div class="field">
				<label for="travelDistance" class="label">Utazási idő</label>
				<select id="travelDistance" name="travelDistance" class="input">
					{#each TRAVEL_DISTANCE_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.travelDistance === opt.value}
							>{opt.label}</option
						>
					{/each}
				</select>
			</div>

			<div class="field">
				<label for="dressCode" class="label">Öltözék</label>
				<select id="dressCode" name="dressCode" class="input">
					{#each DRESS_CODE_OPTIONS as opt (opt.value)}
						<option value={opt.value} selected={data.date.dressCode === opt.value}
							>{opt.label}</option
						>
					{/each}
				</select>
			</div>

			<div class="field">
				<label for="surpriseLevel" class="label">Meglepetés szintje</label>
				<input
					type="range"
					id="surpriseLevel"
					name="surpriseLevel"
					min="0"
					max="100"
					step="1"
					bind:value={surpriseLevel}
					class="w-full accent-status-planned"
				/>
				<p class="mt-1 text-center text-xs text-text-muted">
					{describeSurpriseLevel(surpriseLevel)}
				</p>
			</div>

			<div class="field">
				<label for="notes" class="label">Megjegyzés</label>
				<textarea id="notes" name="notes" rows="3" maxlength="600" class="input resize-none"
					>{data.date.notes}</textarea
				>
			</div>

			<div class="flex gap-3">
				<AnimatedButton href="/admin/dates/{data.date.id}" variant="secondary" fullWidth>
					Mégsem
				</AnimatedButton>
				<AnimatedButton type="submit" variant="primary" fullWidth {loading}>Mentés</AnimatedButton>
			</div>
		</form>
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
		padding: 0.625rem 0.875rem;
		border: 1.5px solid var(--border);
		border-radius: 0.75rem;
		font-size: 0.95rem;
		background: var(--surface);
		color: var(--text-primary);
		outline: none;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
		box-sizing: border-box;
	}

	.input:focus {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(var(--accent), 0.15);
	}
</style>
