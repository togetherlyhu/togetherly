<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import { Heart } from 'lucide-svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';

	interface Props {
		eyebrow: string;
		title: string;
		subtitle: string;
		ctaLabel: string;
		ctaHref: string;
		ctaHint?: string;
		illustration?: Snippet;
	}

	let { eyebrow, title, subtitle, ctaLabel, ctaHref, ctaHint, illustration }: Props = $props();

	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
</script>

<section
	class="relative flex min-h-[92svh] flex-col items-center justify-center px-6 py-20 text-center"
>
	{#if mounted}

		<h1
			in:fly={{ y: 22, duration: 600, delay: 90, easing: quintOut }}
			class="max-w-3xl font-serif text-5xl leading-[1.08] text-text-primary sm:text-6xl md:text-7xl"
		>
			{title}
		</h1>

		<p
			in:fly={{ y: 18, duration: 550, delay: 180, easing: quintOut }}
			class="mt-6 max-w-xl text-balance text-lg leading-relaxed text-text-secondary sm:text-xl"
		>
			{subtitle}
		</p>

		<div in:fade={{ duration: 500, delay: 280 }} class="mt-10 flex flex-col items-center gap-3">
			<AnimatedButton href={ctaHref} size="lg" icon={Heart}>
				{ctaLabel}
			</AnimatedButton>
			{#if ctaHint}
				<p class="text-sm text-text-muted">{ctaHint}</p>
			{/if}
		</div>

		{#if illustration}
			<div in:fade={{ duration: 700, delay: 360 }} class="mt-16 w-full max-w-md">
				{@render illustration()}
			</div>
		{/if}
	{/if}
</section>
