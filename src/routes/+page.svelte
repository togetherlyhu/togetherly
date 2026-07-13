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
			title: 'Hozzatok létre egy privát teret',
			description: 'Adjátok meg a neveteket és email címeteket — ennyi az egész.'
		},
		{
			icon: Wand,
			title: 'Hívjátok meg a partneredet',
			description: 'Küldünk neki egy meghívót, és máris kezdetét veheti a közös tervezés.'
		},
		{
			icon: Calendar,
			title: 'Tervezzetek korlátlan randit',
			description: 'Ötletek, tervezés, emlékek — minden egy helyen, csak a tiétek.'
		}
	];
</script>

<svelte:head>
	<title>Togetherly — tervezzetek együtt randikat</title>
	<meta
		name="description"
		content="Hozzatok létre egy privát teret, ahol közösen tervezhetitek a randikat és megőrizhetitek az emlékeket."
	/>
</svelte:head>

<div class="relative overflow-hidden">
	<AnimatedBackground variant="lively" />
	<FloatingHeart count={14} mode="ambient" />
	<Hero
		eyebrow="Togetherly"
		title="Tervezzetek együtt tökéletes randikat."
		subtitle="Hozzatok létre egy privát teret, ahol közösen tervezhetitek a randikat és megőrizhetitek az emlékeket."
		ctaLabel="Létrehozom a terünket"
		ctaHref="/create"
		ctaHint="Ingyenes, pár perc az egész."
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
