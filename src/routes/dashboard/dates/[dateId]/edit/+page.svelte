<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import {
		ArrowLeft,
		Calendar,
		Clock,
		Euro,
		MessageCircle,
		UtensilsCrossed,
		MapPin,
		Shirt,
		Sparkles,
		CloudSun,
		Footprints,
		Heart,
		Gift
	} from 'lucide-svelte';
	import {
		DATE_TYPE_OPTIONS,
		MOOD_OPTIONS,
		FOOD_OPTIONS,
		WEATHER_OPTIONS,
		TRAVEL_DISTANCE_OPTIONS,
		DRESS_CODE_OPTIONS,
		TIME_SLOT_OPTIONS
	} from '$lib/data/questions';
	import { describeSurpriseLevel } from '$lib/data/questions';
	import { CURRENCY_OPTIONS } from '$lib/utils/currency';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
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
	<title>Randi szerkesztése — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart count={4} mode="ambient" />

	<div class="container">
		<header class="header">
			<a href="/dashboard/dates/{data.date.id}" class="back-link">
				<ArrowLeft class="h-5 w-5" />
				Vissza
			</a>
		</header>

		<h1 class="title">Randi szerkesztése</h1>

		{#if form?.error}
			<div class="error">{form.error}</div>
		{/if}

		<AnimatedCard padding="lg">
			<form
				method="POST"
				action="?/update"
				use:enhance={() => {
					loading = true;
					return async ({ update }) => {
						loading = false;
						await update();
					};
				}}
				class="space-y-5"
			>
				<div class="field">
					<label for="title" class="label">
						<Heart class="inline h-4 w-4" />
						Neve
					</label>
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
					<label for="dateType" class="label">
						<Gift class="inline h-4 w-4" />
						Milyen randi?
					</label>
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
					<label for="mood" class="label">
						<Sparkles class="inline h-4 w-4" />
						Hangulat
					</label>
					<select id="mood" name="mood" class="input">
						{#each MOOD_OPTIONS as opt (opt.value)}
							<option value={opt.value} selected={data.date.mood === opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>

				<div class="field">
					<label for="preferredDate" class="label">
						<Calendar class="inline h-4 w-4" />
						Dátum
					</label>
					<input
						type="date"
						id="preferredDate"
						name="preferredDate"
						value={data.date.preferredDate}
						required
						class="input"
					/>
				</div>

				<div class="grid grid-cols-2 gap-4">
					<div class="field">
						<label for="preferredTimeSlot" class="label">
							<Clock class="inline h-4 w-4" />
							Időpont
						</label>
						<select id="preferredTimeSlot" name="preferredTimeSlot" required class="input">
							{#each TIME_SLOT_OPTIONS as opt (opt.value)}
								<option value={opt.value} selected={data.date.preferredTimeSlot === opt.value}
									>{opt.label}</option
								>
							{/each}
						</select>
					</div>

					<div class="field">
						<label for="preferredTimeExact" class="label"> Pontos idő </label>
						<input
							type="time"
							id="preferredTimeExact"
							name="preferredTimeExact"
							value={data.date.preferredTimeExact}
							class="input"
						/>
					</div>
				</div>

				<div class="field">
					<label class="label">
						<Euro class="inline h-4 w-4" />
						Költségvetés
					</label>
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
					<label for="indoorOutdoor" class="label">
						<MapPin class="inline h-4 w-4" />
						Helyszín
					</label>
					<select id="indoorOutdoor" name="indoorOutdoor" class="input">
						<option value="indoor" selected={data.date.indoorOutdoor === 'indoor'}
							>Fedél alatt</option
						>
						<option value="outdoor" selected={data.date.indoorOutdoor === 'outdoor'}
							>Szabadban</option
						>
					</select>
				</div>

				<div class="field">
					<label for="food" class="label">
						<UtensilsCrossed class="inline h-4 w-4" />
						Étel
					</label>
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
					<label for="weather" class="label">
						<CloudSun class="inline h-4 w-4" />
						Időjárás
					</label>
					<select id="weather" name="weather" class="input">
						{#each WEATHER_OPTIONS as opt (opt.value)}
							<option value={opt.value} selected={data.date.weather === opt.value}
								>{opt.label}</option
							>
						{/each}
					</select>
				</div>

				<div class="field">
					<label for="travelDistance" class="label">
						<Footprints class="inline h-4 w-4" />
						Utazási idő
					</label>
					<select id="travelDistance" name="travelDistance" class="input">
						{#each TRAVEL_DISTANCE_OPTIONS as opt (opt.value)}
							<option value={opt.value} selected={data.date.travelDistance === opt.value}
								>{opt.label}</option
							>
						{/each}
					</select>
				</div>

				<div class="field">
					<label for="dressCode" class="label">
						<Shirt class="inline h-4 w-4" />
						Öltözék
					</label>
					<select id="dressCode" name="dressCode" class="input">
						{#each DRESS_CODE_OPTIONS as opt (opt.value)}
							<option value={opt.value} selected={data.date.dressCode === opt.value}
								>{opt.label}</option
							>
						{/each}
					</select>
				</div>

				<div class="field">
					<label for="surpriseLevel" class="label">
						<Gift class="inline h-4 w-4" />
						Meglepetés szintje
					</label>
					<input
						type="range"
						id="surpriseLevel"
						name="surpriseLevel"
						min="0"
						max="100"
						step="1"
						bind:value={surpriseLevel}
						class="w-full accent-blush-500"
					/>
					<p class="text-xs text-ink-500 text-center mt-1">
						{describeSurpriseLevel(surpriseLevel)}
					</p>
				</div>

				<div class="field">
					<label for="notes" class="label">
						<MessageCircle class="inline h-4 w-4" />
						Megjegyzés
					</label>
					<textarea id="notes" name="notes" rows="3" maxlength="600" class="input resize-none"
						>{data.date.notes}</textarea
					>
				</div>

				<div class="flex gap-3">
					<AnimatedButton href="/dashboard/dates/{data.date.id}" variant="secondary" fullWidth>
						Mégsem
					</AnimatedButton>
					<AnimatedButton type="submit" variant="primary" fullWidth {loading}>
						Mentés
					</AnimatedButton>
				</div>
			</form>
		</AnimatedCard>
	</div>
</div>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 2rem 1rem 5rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 500px;
		margin: 0 auto;
	}

	.header {
		margin-bottom: 1.5rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 0.9rem;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--text-primary);
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0 0 1.5rem;
		text-align: center;
	}

	.error {
		background: #fee;
		color: var(--danger);
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1rem;
		font-size: 0.9rem;
		text-align: center;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.label {
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--text-secondary);
		display: flex;
		align-items: center;
		gap: 0.375rem;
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
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.15);
	}
</style>
