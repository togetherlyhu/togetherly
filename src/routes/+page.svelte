<script lang="ts">
	import { ListChecks, Wand, Calendar } from 'lucide-svelte';
	import AnimatedBackground from '$lib/components/animations/AnimatedBackground.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import Hero from '$lib/components/layout/Hero.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';

	const steps = [
		{
			icon: ListChecks,
			title: 'Válaszolj pár kérdésre',
			description: 'Hangulat, konyha, időjárás, meglepetés — pár perc, és kész a terv.'
		},
		{
			icon: Wand,
			title: 'Én összerakom a részleteket',
			description: 'A válaszaid alapján összeállítok egy randitervet pár ötlettel.'
		},
		{
			icon: Calendar,
			title: 'Mentsd el, és irány a randi',
			description: 'Bekerül a naptáratokba, és jön egy szép emlékeztető email is.'
		}
	];
</script>

<svelte:head>
	<title>Randitervező 2000 — randitervező</title>
	<meta
		name="description"
		content="Egy kis segítség a következő randitokhoz — válaszolj pár kérdésre, és összerakom a tökéletes estét."
	/>
</svelte:head>

<div class="relative overflow-hidden">
	<AnimatedBackground variant="lively" />
	<FloatingHeart count={14} mode="ambient" />
	<Hero
		eyebrow="Randitervező 2000"
		title="Tervezzünk egy estét, amit sokáig emlegetünk majd."
		subtitle="Válaszolj pár kérdésre, és kirakom a tökéletes randit — naptárba mentve, egy kis meglepetéssel."
		ctaLabel="Tervezzük meg a randit"
		ctaHref="/plan"
		ctaHint="Kb. 3 perc az egész."
	/>
</div>

<section class="relative mx-auto max-w-5xl px-6 pb-24">
	<div class="grid gap-5 sm:grid-cols-3">
		{#each steps as step, index (step.title)}
			<AnimatedCard hoverLift padding="lg" class="flex flex-col items-start gap-4">
				<span
					class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700"
				>
					<step.icon class="h-6 w-6" aria-hidden="true" />
				</span>
				<div>
					<p class="mb-1 text-xs font-semibold tracking-wide text-blush-500 uppercase">
						{index + 1}. lépés
					</p>
					<h3 class="font-serif text-xl text-ink-900">{step.title}</h3>
					<p class="mt-2 text-sm leading-relaxed text-ink-600">{step.description}</p>
				</div>
			</AnimatedCard>
		{/each}
	</div>
</section>

<Footer />
