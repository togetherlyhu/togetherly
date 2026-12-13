<script lang="ts">
	import { onMount } from 'svelte';
	import { christmas } from '$lib/stores/christmas.svelte';
	import Snowfall from './Snowfall.svelte';

	let reducedMotion = $state(false);

	onMount(() => {
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => (reducedMotion = media.matches);
		update();
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	});
</script>

{#if christmas.active}
	{#if christmas.preferences.decorations && christmas.preferences.snowfall && christmas.preferences.animations && !reducedMotion}
		<div class="christmas-effects" aria-hidden="true">
			<Snowfall />
		</div>
	{/if}
	{#if christmas.preferences.fairyLights}
		<div class="christmas-lights-layer" aria-hidden="true">
			<div class="fairy-lights">
				{#each Array(18) as _, index (index)}
					<span style={`--light-index:${index}`}></span>
				{/each}
			</div>
		</div>
	{/if}
{/if}

<style>
	.christmas-effects {
		position: fixed;
		inset: 0;
		z-index: 20;
		pointer-events: none;
		overflow: hidden;
	}

	.christmas-lights-layer {
		position: fixed;
		inset: 0;
		z-index: 50;
		pointer-events: none;
	}

	.fairy-lights {
		position: absolute;
		top: 8px;
		left: 8px;
		right: 8px;
		height: 22px;
		display: flex;
		justify-content: space-around;
		filter: drop-shadow(0 0 5px rgba(255, 196, 92, 0.9));
	}

	.fairy-lights::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 3px;
		height: 8px;
		border-bottom: 1px solid rgba(147, 95, 64, 0.45);
		border-radius: 50%;
	}

	.fairy-lights span {
		width: 7px;
		height: 7px;
		margin-top: 12px;
		border-radius: 50%;
		background: #ffc45c;
		box-shadow: 0 0 8px #ffd978;
		animation: twinkle 2s ease-in-out infinite alternate;
		animation-delay: calc(var(--light-index) * -0.13s);
	}

	@keyframes twinkle {
		from {
			opacity: 0.35;
			transform: scale(0.75);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fairy-lights span {
			animation: none;
		}
	}
</style>
