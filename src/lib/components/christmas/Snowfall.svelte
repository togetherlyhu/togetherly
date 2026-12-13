<script lang="ts">
	import { onMount } from 'svelte';

	let count = $state(18);
	const flakes = $derived(
		Array.from({ length: count }, (_, index) => ({
			index,
			left: (index * 37 + 11) % 100,
			size: 2 + ((index * 5) % 6),
			duration: 9 + ((index * 7) % 12),
			delay: -((index * 3) % 15),
			drift: -30 + ((index * 19) % 61)
		}))
	);

	onMount(() => {
		const updateCount = () => {
			count = window.innerWidth < 700 ? 18 : window.innerWidth < 1200 ? 34 : 48;
		};
		updateCount();
		window.addEventListener('resize', updateCount, { passive: true });
		return () => window.removeEventListener('resize', updateCount);
	});
</script>

<div class="snowfall">
	{#each flakes as flake (flake.index)}
		<span
			style={`left:${flake.left}%;--size:${flake.size}px;--duration:${flake.duration}s;--delay:${flake.delay}s;--drift:${flake.drift}px`}
		></span>
	{/each}
</div>

<style>
	.snowfall {
		position: absolute;
		inset: 0;
	}

	.snowfall span {
		position: absolute;
		top: -12px;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		background: var(--text-primary);
		box-shadow: 0 0 5px var(--text-primary);
		opacity: 0.16;
		animation: snow var(--duration) linear var(--delay) infinite;
	}

	:global(.dark) .snowfall span {
		opacity: 0.48;
	}

	@media (prefers-reduced-motion: reduce) {
		.snowfall span {
			display: none;
			animation: none;
		}
	}

	@keyframes snow {
		0% {
			transform: translate3d(0, -12px, 0);
		}
		50% {
			transform: translate3d(var(--drift), 50vh, 0);
		}
		100% {
			transform: translate3d(calc(var(--drift) * -0.35), 110vh, 0);
		}
	}
</style>
