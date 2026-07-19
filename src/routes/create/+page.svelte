<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let step = $state(0);
	let submitting = $state(false);
	let error = $state('');
	let ownerNameInput: HTMLInputElement | undefined = $state();

	// Step 0: Your info
	let ownerName = $state('');
	let ownerNameInitialized = false;

	// Step 1: Partner info
	let partnerName = $state('');
	let partnerEmail = $state('');

	// Step 2: Preferences
	let spaceName = $state('');
	let favoriteDateTypes = $state('');
	let interests = $state('');
	let budgetPreference = $state('');
	let dislikes = $state('');

	const dateTypeOptions = [
		'Városi séta',
		'Vacsi otthon',
		'Természetjárás',
		'Mozi/sorozatnézés',
		'Főzés együtt',
		'Sport/aktivitás',
		'Kulturális program',
		'Utazás/bőrrandevú'
	];

	const activityOptions = [
		'Főzés',
		'Túrázás',
		'Filmek',
		'Könyvek',
		'Zene',
		'Sport',
		'Utazás',
		'Fotózás',
		'Társasozás',
		'Kertészkedés'
	];

	function nextStep() {
		if (step === 0) {
			const domValue = ownerNameInput?.value?.trim() ?? '';
			if (domValue && !ownerName.trim()) {
				ownerName = domValue;
			}
			if (!ownerName.trim()) {
				error = 'Kérjük, add meg a neved.';
				return;
			}
		}
		if (step === 1 && (!partnerName.trim() || !partnerEmail.trim())) {
			error = 'Kérjük, töltsd ki a partnered adatait.';
			return;
		}
		if (step === 1 && !partnerEmail.includes('@')) {
			error = 'Kérjük, adj meg egy érvényes email címet.';
			return;
		}
		error = '';
		step++;
	}

	function prevStep() {
		error = '';
		step--;
	}

	function toggleFromList(list: string, value: string): string {
		const items = list ? list.split(',').map((s) => s.trim()) : [];
		const index = items.indexOf(value);
		if (index === -1) {
			items.push(value);
		} else {
			items.splice(index, 1);
		}
		return items.filter(Boolean).join(',');
	}

	onMount(() => {
		if (page.data.participantName && !ownerNameInitialized) {
			ownerName = page.data.participantName;
			ownerNameInitialized = true;
		}
	});
</script>

<svelte:head>sınaúj közös tér — Togetherly</svelte:head>

<div class="page">
	<FloatingHeart />

	<div class="container">
		<header class="header">
			<h1 class="title">Közös tér létrehozása</h1>
			<p class="subtitle">
				{#if step === 0}
					Mesélj magadról
				{:else if step === 1}
					Hívd meg a partnered
				{:else}
					Állítsátok be az ízléseteket
				{/if}
			</p>
		</header>

		<div class="progress-bar">
			<div class="progress-fill" style="width: {((step + 1) / 3) * 100}%"></div>
		</div>

		{#if error}
			<div class="error">{error}</div>
		{/if}

		{#if form?.error}
			<div class="error">{form.error}</div>
		{/if}

		<form
			method="POST"
			action="?/submit"
			use:enhance={() => {
				submitting = true;
				error = '';
				return async ({ result }) => {
					submitting = false;
					if (result.type === 'redirect') {
						await goto(result.location);
					} else if (result.type === 'failure') {
						error = (result.data?.error as string) || 'Valami hiba történt.';
					}
				};
			}}
		>
			<input type="hidden" name="ownerName" value={ownerName} />
			<input type="hidden" name="partnerName" value={partnerName} />
			<input type="hidden" name="partnerEmail" value={partnerEmail} />
			<input type="hidden" name="spaceName" value={spaceName} />
			{#if step === 0}
				<AnimatedCard>
					<div class="form-group">
						<label for="ownerName" class="label">A te neved</label>
						<input
							type="text"
							id="ownerName"
							name="ownerName"
							bind:this={ownerNameInput}
							bind:value={ownerName}
							oninput={() => {
								ownerName = ownerNameInput?.value ?? ownerName;
								error = '';
							}}
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									nextStep();
								}
							}}
							class="input"
							placeholder="pl. Anna"
							required
						/>
					</div>
				</AnimatedCard>

				<div class="nav-buttons">
					<AnimatedButton onclick={() => goto('/')} variant="ghost">Vissza</AnimatedButton>
					<AnimatedButton onclick={nextStep} variant="primary">Következő</AnimatedButton>
				</div>
			{:else if step === 1}
				<AnimatedCard>
					<div class="form-group">
						<label for="partnerName" class="label">Partnered neve</label>
						<input
							type="text"
							id="partnerName"
							name="partnerName"
							bind:value={partnerName}
							class="input"
							placeholder="pl. Bence"
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									nextStep();
								}
							}}
							required
						/>
					</div>
					<div class="form-group">
						<label for="partnerEmail" class="label">Partnered email címe</label>
						<input
							type="email"
							id="partnerEmail"
							name="partnerEmail"
							bind:value={partnerEmail}
							class="input"
							placeholder="bence@pelda.hu"
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									nextStep();
								}
							}}
							required
						/>
						<p class="help">Meghívó emailt küldünk neki a közös térbe.</p>
					</div>
				</AnimatedCard>

				<div class="nav-buttons">
					<AnimatedButton onclick={prevStep} variant="ghost">Vissza</AnimatedButton>
					<AnimatedButton onclick={nextStep} variant="primary">Következő</AnimatedButton>
				</div>
			{:else}
				<AnimatedCard>
					<div class="form-group">
						<label for="spaceName" class="label">Tereitek neve (opcionális)</label>
						<input
							type="text"
							id="spaceName"
							bind:value={spaceName}
							class="input"
							placeholder="Alapértelmezés: {ownerName || '...'} + {partnerName || '...'}"
							maxlength={50}
						/>
						<p class="help">
							Ez jelenik meg a kezelőpulton. Ha üresen hagyod, a neveitek leszneknek.
						</p>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="favoriteDateTypes" class="label">Kedvenc randi típusok</label>
						<div class="chip-group">
							{#each dateTypeOptions as option (option)}
								<button
									type="button"
									class="chip"
									class:selected={favoriteDateTypes.split(',').includes(option)}
									onclick={() => {
										favoriteDateTypes = toggleFromList(favoriteDateTypes, option);
									}}
								>
									{option}
								</button>
							{/each}
						</div>
						<input
							type="hidden"
							id="favoriteDateTypes"
							name="favoriteDateTypes"
							value={favoriteDateTypes}
						/>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="interests" class="label">Érdeklődési körök</label>
						<div class="chip-group">
							{#each activityOptions as option (option)}
								<button
									type="button"
									class="chip"
									class:selected={interests.split(',').includes(option)}
									onclick={() => {
										interests = toggleFromList(interests, option);
									}}
								>
									{option}
								</button>
							{/each}
						</div>
						<input type="hidden" id="interests" name="interests" value={interests} />
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="budgetPreference" class="label">Költségvetés</label>
						<select
							id="budgetPreference"
							name="budgetPreference"
							bind:value={budgetPreference}
							class="input"
						>
							<option value="">Nem fontos</option>
							<option value="spendo">Mindegy, költekezünk</option>
							<option value="balanced">Kiegyensúlyozott</option>
							<option value="save">Költséghatékony</option>
							<option value="free">Ingyenes programok</option>
						</select>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="dislikes" class="label">Ami nem tetszik (opcionális)</label>
						<input
							type="text"
							id="dislikes"
							name="dislikes"
							bind:value={dislikes}
							class="input"
							placeholder="pl. horrorfilmek, extrém sportok"
							onkeydown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									(e.target as HTMLElement)?.closest('form')?.requestSubmit();
								}
							}}
						/>
						<p class="help">Vesszővel elválasztva.</p>
					</div>
				</AnimatedCard>

				<div class="nav-buttons">
					<AnimatedButton onclick={prevStep} variant="ghost">Vissza</AnimatedButton>
					<AnimatedButton type="submit" variant="primary" disabled={submitting}>
						{submitting ? 'Létrehozás...' : 'Létrehozás ♥'}
					</AnimatedButton>
				</div>
			{/if}
		</form>
	</div>
</div>

<style>
	.page {
		min-height: 100vh;
		background: var(--page-gradient);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 2rem 1rem;
	}

	.container {
		width: 100%;
		max-width: 500px;
	}

	.header {
		text-align: center;
		margin-bottom: 2rem;
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 2rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0 0 0.5rem;
	}

	.subtitle {
		font-size: 1rem;
		color: var(--text-secondary);
		margin: 0;
	}

	.progress-bar {
		height: 4px;
		background: var(--border);
		border-radius: 2px;
		margin-bottom: 1.5rem;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: var(--accent);
		border-radius: 2px;
		transition: width 0.3s ease;
	}

	.error {
		background: var(--bg-secondary);
		color: var(--danger);
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1rem;
		font-size: 0.9rem;
		text-align: center;
	}

	.form-group {
		margin-bottom: 1.5rem;
	}

	.label {
		display: block;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: 0.5rem;
	}

	.input {
		width: 100%;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		font-size: 1rem;
		background: var(--surface);
		color: var(--text-primary);
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
		box-sizing: border-box;
	}

	.input:focus {
		outline: none;
		border-color: var(--accent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent);
	}

	.help {
		font-size: 0.8rem;
		color: var(--text-muted);
		margin: 0.5rem 0 0;
	}

	.chip-group {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.chip {
		padding: 0.5rem 1rem;
		border: 1px solid var(--border);
		border-radius: 2rem;
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.85rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.chip:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	.chip.selected {
		background: var(--accent);
		color: #fff;
		border-color: transparent;
	}

	.nav-buttons {
		display: flex;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.nav-buttons > :global(*) {
		flex: 1;
	}

	select.input {
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23999' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 1rem center;
		padding-right: 2.5rem;
	}
</style>
