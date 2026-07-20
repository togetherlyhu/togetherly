<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import { ArrowLeft, Heart } from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let rating = $state(data.memory.rating ?? 0);
	let hoverRating = $state(0);
	// svelte-ignore state_referenced_locally
	let favoriteMoment = $state(data.memory.favoriteMoment ?? '');
	// svelte-ignore state_referenced_locally
	let notes = $state(data.memory.notes ?? '');
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Emlék szerkesztése — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart count={4} mode="ambient" />

	<div class="container">
		<header class="header">
			<a href="/dashboard/dates/{data.dateId}" class="back-link">
				<ArrowLeft class="h-5 w-5" />
				Vissza a randihoz
			</a>
		</header>

		<div class="title-section">
			<span
				class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
			>
				<Heart class="h-8 w-8" strokeWidth={2} />
			</span>
			<h1 class="title">Emlék szerkesztése</h1>
			<p class="subtitle">{data.dateTitle ?? 'Randi'}</p>
		</div>

		{#if form?.error}
			<div class="error">{form.error}</div>
		{/if}

		<form
			method="POST"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					submitting = false;
					await update();
				};
			}}
		>
			<div class="card-stack">
				<AnimatedCard>
					<div class="form-group">
						<!-- svelte-ignore a11y_label_has_associated_control -->
						<label class="label">Milyen volt?</label>
						<div class="rating-stars">
							{#each Array(5) as _, i (i)}
								<button
									type="button"
									class="star"
									class:filled={i < (hoverRating || rating)}
									onmouseenter={() => (hoverRating = i + 1)}
									onmouseleave={() => (hoverRating = 0)}
									onclick={() => (rating = i + 1)}
								>
									★
								</button>
							{/each}
							{#if rating}
								<span class="rating-label">{rating}/5</span>
							{/if}
						</div>
						<input type="hidden" name="rating" value={rating} />
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="favoriteMoment" class="label">Kedvenc pillanat *</label>
						<input
							type="text"
							id="favoriteMoment"
							name="favoriteMoment"
							bind:value={favoriteMoment}
							class="input"
							placeholder="pl. Amikor a naplementét néztük együtt"
							required
						/>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="notes" class="label">Megjegyzés (opcionális)</label>
						<textarea
							id="notes"
							name="notes"
							bind:value={notes}
							rows={4}
							class="input textarea"
							placeholder="Meséld el, mi történt..."></textarea>
					</div>
				</AnimatedCard>
			</div>

			<div class="actions">
				<AnimatedButton type="submit" variant="primary" loading={submitting}>Mentés</AnimatedButton>
				<AnimatedButton href="/dashboard/dates/{data.dateId}" variant="secondary">
					Mégsem
				</AnimatedButton>
			</div>
		</form>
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

	.title-section {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0.75rem 0 0.25rem;
	}

	.subtitle {
		font-size: 1rem;
		color: var(--text-secondary);
		margin: 0;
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

	.form-group {
		margin-bottom: 0.5rem;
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
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.2);
	}

	.textarea {
		resize: vertical;
		min-height: 100px;
	}

	.rating-stars {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.star {
		font-size: 2rem;
		color: var(--text-muted);
		cursor: pointer;
		transition:
			color 0.15s,
			transform 0.15s;
		background: none;
		border: none;
		padding: 0;
		line-height: 1;
	}

	.star:hover {
		transform: scale(1.1);
	}

	.star.filled {
		color: #f59e0b;
	}

	.rating-label {
		font-size: 0.9rem;
		color: var(--text-secondary);
		margin-left: 0.5rem;
	}

	.card-stack {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.actions {
		display: flex;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.actions > :global(*) {
		flex: 1;
	}
</style>
