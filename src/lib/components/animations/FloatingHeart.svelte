<script lang="ts">
	import { motionPreference } from '$lib/stores/motionPreference.svelte';

	interface Props {
		count?: number;
		mode?: 'ambient' | 'burst';
		spread?: boolean;
	}

	let { count = 12, mode = 'ambient', spread = false }: Props = $props();

	interface HeartSpec {
		id: string;
		left: number;
		size: number;
		duration: number;
		delay: number;
		top: number;
		drift: number;
		colorClass: string;
		rotate: number;
	}

	const colorClasses = ['text-blush-200', 'text-blush-300', 'text-blush-400', 'text-rosegold-300'];

	function randomHearts(n: number, burst: boolean, spread: boolean): HeartSpec[] {
		return Array.from({ length: n }, (_, i) => ({
			id: `${mode}-${i}-${Math.random().toString(36).slice(2, 8)}`,
			left: Math.random() * 100,
			size: 14 + Math.random() * 20,
			duration: burst ? 1.6 + Math.random() * 1 : 8 + Math.random() * 10,
			delay: burst ? Math.random() * 0.5 : spread ? Math.random() * 2 : Math.random() * 10,
			top: i < Math.ceil(n / 2) ? Math.random() * 25 : 25 + Math.random() * 75,
			drift: (Math.random() - 0.5) * (spread ? 320 : 120),
			colorClass: colorClasses[Math.floor(Math.random() * colorClasses.length)],
			rotate: (Math.random() - 0.5) * 60
		}));
	}

	const hearts = $derived(
		motionPreference.reduced ? [] : randomHearts(count, mode === 'burst', spread)
	);
</script>

<div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
	{#each hearts as heart (heart.id)}
		<svg
			class={[
				heart.colorClass,
				mode === 'burst' ? 'heart-burst' : spread ? 'heart-spread' : 'heart-ambient',
				'absolute'
			]}
			style:left="{heart.left}%"
			style:width="{heart.size}px"
			style:height="{heart.size}px"
			style:--duration="{heart.duration}s"
			style:--delay="{heart.delay}s"
			style:--top="{heart.top}%"
			style:--drift="{heart.drift}px"
			style:--rotate="{heart.rotate}deg"
			viewBox="0 0 24 24"
			fill="currentColor"
		>
			<path
				d="M12 21s-6.716-4.35-9.428-8.09C.29 9.66 1.02 5.9 4.2 4.4 6.51 3.31 9.2 4.06 12 7.02c2.8-2.96 5.49-3.71 7.8-2.62 3.18 1.5 3.91 5.26 1.63 8.51C18.716 16.65 12 21 12 21z"
			/>
		</svg>
	{/each}
</div>

<style>
	.heart-ambient {
		bottom: -10%;
		opacity: 0;
		animation: heart-float var(--duration) ease-in-out var(--delay) infinite;
	}

	.heart-spread {
		top: var(--top);
		opacity: 0;
		animation: heart-reveal-drift var(--duration) ease-in-out var(--delay) infinite;
	}

	.heart-burst {
		bottom: 10%;
		opacity: 0;
		animation: heart-burst-anim var(--duration) cubic-bezier(0.16, 1, 0.3, 1) var(--delay) forwards;
	}

	@keyframes heart-float {
		0% {
			transform: translateY(0) translateX(0) rotate(0deg);
			opacity: 0;
		}
		10% {
			opacity: 0.55;
		}
		50% {
			transform: translateY(-55vh) translateX(calc(var(--drift) * 0.5))
				rotate(calc(var(--rotate) * 0.5));
		}
		90% {
			opacity: 0.3;
		}
		100% {
			transform: translateY(-115vh) translateX(var(--drift)) rotate(var(--rotate));
			opacity: 0;
		}
	}

	@keyframes heart-burst-anim {
		0% {
			transform: translateY(0) translateX(0) scale(0.4) rotate(0deg);
			opacity: 0;
		}
		15% {
			opacity: 1;
			transform: translateY(-10vh) scale(1) rotate(calc(var(--rotate) * 0.3));
		}
		100% {
			transform: translateY(-70vh) translateX(var(--drift)) scale(0.8) rotate(var(--rotate));
			opacity: 0;
		}
	}

	@keyframes heart-reveal-drift {
		0% {
			transform: translate(0, 0) scale(0.7) rotate(0deg);
			opacity: 0;
		}
		12% {
			transform: translate(calc(var(--drift) * 0.35), -18px) scale(1)
				rotate(calc(var(--rotate) * 0.35));
			opacity: 0.5;
		}
		35% {
			transform: translate(var(--drift), 22px) scale(1.05) rotate(var(--rotate));
			opacity: 0.62;
		}
		62% {
			transform: translate(calc(var(--drift) * -0.5), -28px) scale(0.92)
				rotate(calc(var(--rotate) * -0.5));
			opacity: 0.42;
		}
		84% {
			transform: translate(calc(var(--drift) * 0.45), 12px) scale(1) rotate(var(--rotate));
			opacity: 0.5;
		}
		100% {
			transform: translate(0, 0) scale(0.7) rotate(0deg);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.heart-spread {
			animation: none;
			opacity: 0.45;
		}
	}
</style>
