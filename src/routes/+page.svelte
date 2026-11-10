<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ListChecks,
		Wand,
		Calendar,
		Lock,
		CalendarHeart,
		BookHeart,
		Sparkles
	} from 'lucide-svelte';
	import AnimatedBackground from '$lib/components/animations/AnimatedBackground.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import Hero from '$lib/components/layout/Hero.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import WhatsNew from '$lib/components/changelog/WhatsNew.svelte';
	import { Heart } from 'lucide-svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { theme } from '$lib/stores/theme.svelte';

	onMount(() => {
		consumeToast();
	});

	const steps = [
		{
			icon: ListChecks,
			title: 'Hozzátok létre a saját kis helyeteket',
			description:
				'Adjátok meg a neveteket és az email címeteket, és már indulhat is a közös kaland.'
		},
		{
			icon: Wand,
			title: 'Hívjátok meg egymást',
			description:
				'Küldünk egy meghívót emailben, amivel a párotok egyetlen kattintással csatlakozhat.'
		},
		{
			icon: Calendar,
			title: 'Szervezzetek felejthetetlen randikat',
			description:
				'Találjatok ki új programokat, tervezzétek meg őket együtt, és őrizzétek meg a legszebb emlékeket.'
		}
	];

	const features = [
		{
			icon: Lock,
			title: 'Privát közös tér',
			description: 'A ti kizárólagos helyetek. Csak ti és a partnered férhettek hozzá — senki más.'
		},
		{
			icon: CalendarHeart,
			title: 'Randitervező',
			description: 'Ötleteljetek, tervezzetek meg egy dátumot, és valósítsátok meg a randikat.'
		},
		{
			icon: BookHeart,
			title: 'Emlékek',
			description: 'Őrizzétek meg a legszebb pillanatokat értékelésekkel és jegyzetekkel.'
		},
		{
			icon: Sparkles,
			title: 'Jelszó nélküli bejelentkezés',
			description: 'Egyszerű email-es kód — nincs jelszókezelés, nincs elfelejtett jelszó.'
		}
	];
</script>

<svelte:head>
	<title>Togetherly — tervezzetek együtt randikat</title>
	<meta
		name="description"
		content="Hozzatok létre egy privát teret, ahol közösen tervezhetitek a randikat és megőrizhetitek az emlékeket."
	/>
	<meta property="og:title" content="Togetherly — tervezzetek együtt randikat" />
	<meta
		property="og:description"
		content="Hozzatok létre egy privát teret, ahol közösen tervezhetitek a randikat és megőrizhetitek az emlékeket."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="hu_HU" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Togetherly — tervezzetek együtt randikat" />
</svelte:head>

<div class="relative overflow-hidden">
	<button type="button" class="theme-toggle" onclick={() => theme.cycle()} aria-label="Téma váltás">
		{#if theme.resolved === 'dark'}
			<svg
				class="h-5 w-5"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
			</svg>
		{:else}
			<svg
				class="h-5 w-5"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<circle cx="12" cy="12" r="5" />
				<line x1="12" y1="1" x2="12" y2="3" />
				<line x1="12" y1="21" x2="12" y2="23" />
				<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
				<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
				<line x1="1" y1="12" x2="3" y2="12" />
				<line x1="21" y1="12" x2="23" y2="12" />
				<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
				<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
			</svg>
		{/if}
	</button>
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

<!-- How it works -->
<section class="relative mx-auto max-w-5xl px-6 pb-20">
	<h2 class="mb-10 text-center font-serif text-3xl text-ink-900 sm:text-4xl">Hogyan működik?</h2>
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

<!-- Features -->
<section class="relative mx-auto max-w-5xl px-6 pb-20">
	<h2 class="mb-4 text-center font-serif text-3xl text-ink-900 sm:text-4xl">
		Mit nyújt a Togetherly?
	</h2>
	<p class="mb-10 text-center text-ink-600">
		Minden, amire szükségetek van a közös randik tervezéséhez.
	</p>
	<div class="grid gap-5 sm:grid-cols-2">
		{#each features as feature (feature.title)}
			<AnimatedCard hoverLift padding="lg" class="flex items-start gap-4">
				<span
					class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700"
				>
					<feature.icon class="h-5 w-5" aria-hidden="true" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-ink-900">{feature.title}</h3>
					<p class="mt-1 text-sm leading-relaxed text-ink-600">{feature.description}</p>
				</div>
			</AnimatedCard>
		{/each}
	</div>
</section>

<!-- What's New -->
<WhatsNew />

<!-- CTA banner -->
<section class="relative mx-auto max-w-3xl px-6 pb-24">
	<div
		class="rounded-3xl bg-gradient-to-br from-blush-50 to-blush-100 px-8 py-14 text-center shadow-card"
	>
		<h2 class="mb-3 font-serif text-2xl text-ink-900 sm:text-3xl">Készen álltok?</h2>
		<p class="mb-8 text-ink-600">
			Hozzátok létre a közös tereteket, és kezdjétek el a közös tervezést még ma.
		</p>
		<AnimatedButton href="/create" size="lg" icon={Heart}>Létrehozom a terünket</AnimatedButton>
	</div>
</section>

<Footer />

<style>
	.theme-toggle {
		position: fixed;
		top: 1rem;
		right: 1rem;
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 999px;
		border: 1.5px solid var(--border);
		background: var(--surface);
		backdrop-filter: blur(8px);
		color: var(--text-muted);
		cursor: pointer;
		transition: all 0.2s;
		box-shadow: var(--shadow-card);
	}

	.theme-toggle:hover {
		color: var(--accent);
		border-color: var(--color-blush-300);
		background: var(--color-blush-50);
	}
</style>
