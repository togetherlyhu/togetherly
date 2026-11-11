<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ListChecks,
		Wand,
		Calendar,
		Lock,
		CalendarHeart,
		BookHeart,
		Sparkles,
		Server,
		Heart,
		Check,
		BookOpen,
		HeartHandshake,
		ArrowRight,
		Award,
		Palette,
		Snowflake,
		Download
	} from 'lucide-svelte';
	import AnimatedBackground from '$lib/components/animations/AnimatedBackground.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import LandingNavbar from '$lib/components/layout/LandingNavbar.svelte';
	import Hero from '$lib/components/layout/Hero.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import WhatsNew from '$lib/components/changelog/WhatsNew.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import type { PageData } from './$types';
	import { PLUS_PRICING, formatHuf, SAVINGS_PERCENT } from '$lib/config/pricing';
	import type { BillingInterval } from '$lib/config/pricing';
	import SegmentedToggle from '$lib/components/ui/SegmentedToggle.svelte';

	let { data }: { data: PageData } = $props();

	let billing = $state<BillingInterval>('monthly');

	const plusPrice = $derived(billing === 'monthly' ? PLUS_PRICING.monthly : PLUS_PRICING.yearly);
	const plusInterval = $derived(billing === 'monthly' ? 'hó' : 'év');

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

<div class="landing-page relative isolate">
	<div
		class="landing-background pointer-events-none absolute inset-0 z-0 overflow-hidden"
		aria-hidden="true"
	>
		<AnimatedBackground variant="lively" />
		<FloatingHeart count={14} mode="ambient" spread />
	</div>

	<div class="relative z-10">
		<LandingNavbar isAuthenticated={data.isAuthenticated} accountHref={data.accountHref} />

		<div class="relative">
			<Hero
				eyebrow="Togetherly"
				title="Tervezzetek együtt tökéletes randikat."
				subtitle="Hozzatok létre egy privát teret, ahol közösen tervezhetitek a randikat és megőrizhetitek az emlékeket."
				ctaLabel={data.primaryLabel}
				ctaHref={data.primaryHref}
				ctaHint={data.isAuthenticated ? undefined : 'Ingyenes, pár perc az egész.'}
			/>
		</div>

		<!-- How it works -->
		<section id="how-it-works" class="relative mx-auto max-w-5xl scroll-mt-24 px-6 pb-20">
			<h2 class="mb-10 text-center font-serif text-3xl text-ink-900 sm:text-4xl">
				Hogyan működik?
			</h2>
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
		<section id="features" class="relative mx-auto max-w-5xl scroll-mt-24 px-6 pb-20">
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

		<!-- Pricing -->
		<section
			id="pricing"
			aria-labelledby="pricing-heading"
			class="relative mx-auto max-w-6xl scroll-mt-24 px-6 pb-20"
		>
			<h2
				id="pricing-heading"
				class="mb-4 text-center font-serif text-3xl text-ink-900 sm:text-4xl"
			>
				Árazás
			</h2>
			<p class="mb-10 text-center text-ink-600">
				A Togetherly ingyenesen használható. A Plus a projekt támogatásának módja — soha nem fizetős
				fal.
			</p>

			<div class="mx-auto mb-12 max-w-md">
				<SegmentedToggle
					options={[
						{ value: 'monthly', label: 'Havi' },
						{ value: 'yearly', label: 'Éves (ajánlott)' }
					]}
					value={billing}
					onselect={(v) => (billing = v as BillingInterval)}
				/>
			</div>

			<div class="grid gap-8 md:grid-cols-3">
				<!-- Self-hosted -->
				<AnimatedCard
					padding="lg"
					class="flex h-full flex-col transition-all duration-300 md:order-1 hover:scale-\[1.02\]"
				>
					<div class="flex items-start gap-4">
						<span
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700"
						>
							<Server class="h-5 w-5" aria-hidden="true" />
						</span>
						<div>
							<h3 class="font-serif text-xl text-ink-900">Self-hosted</h3>
							<p class="mt-1 text-sm leading-relaxed text-ink-600">
								Nyílt forráskódú és teljesen önállóan üzemeltetett. Futtasd a Togetherlyt, ahol csak
								szeretnéd.
							</p>
						</div>
					</div>

					<div class="mt-6">
						<p class="font-serif text-4xl text-ink-900">Ingyenes</p>
						<p class="mt-1 text-sm text-ink-600">Saját tárhely · Önálló üzemeltetés</p>
					</div>

					<div class="my-4 border-t border-border-subtle"></div>
					<ul class="mt-4 space-y-2 text-sm text-ink-600">
						<li class="flex items-start gap-2">
							<Check class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Teljes alkalmazás</span>
						</li>
						<li class="flex items-start gap-2">
							<Server class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Saját tárhely</span>
						</li>
						<li class="flex items-start gap-2">
							<Heart class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Közösségi támogatás</span>
						</li>
						<li class="flex items-start gap-2">
							<Award class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Testreszabható jelvény</span>
						</li>
						<li class="flex items-start gap-2">
							<HeartHandshake class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Saját infrastruktúra</span>
						</li>
						<li class="flex items-start gap-2">
							<Sparkles class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Telepítéstől függő hozzáférés</span>
						</li>
						<li class="flex items-start gap-2">
							<Palette class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Egyedi díszítések</span>
						</li>
						<li class="flex items-start gap-2">
							<Snowflake class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Egyedi díszítések</span>
						</li>
						<li class="flex items-start gap-2">
							<Download class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Telepítéstől függő hozzáférés</span>
						</li>
						<li class="flex items-start gap-2">
							<Wand class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>AI randi generálás *</span>
						</li>
					</ul>

					<div class="mt-auto pt-8">
						<AnimatedButton
							href="https://docs.togetherly.hu"
							target="_blank"
							rel="noopener noreferrer"
							variant="secondary"
							class="w-full [&>span]:whitespace-normal [&>span]:break-words"
							icon={BookOpen}
							iconPosition="left"
						>
							Útmutató
						</AnimatedButton>
					</div>
				</AnimatedCard>

				<!-- Free -->
				<AnimatedCard
					padding="lg"
					class="flex h-full flex-col transition-all duration-300 md:order-3 hover:scale-\[1.02\]"
				>
					<div class="flex items-start gap-4">
						<span
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700"
						>
							<Heart class="h-5 w-5" aria-hidden="true" />
						</span>
						<div>
							<h3 class="font-serif text-xl text-ink-900">Ingyenes</h3>
							<p class="mt-1 text-sm leading-relaxed text-ink-600">
								Minden, amire szükségetek van a közös randitervezéshez.
							</p>
						</div>
					</div>

					<div class="mt-6">
						<p class="font-serif text-4xl text-ink-900">0 Ft</p>
						<p class="mt-1 text-sm text-ink-600">/ örökre ingyenes</p>
						<p class="mt-1 text-sm text-ink-600">Nincs szükség bankkártyára.</p>
					</div>

					<div class="my-4 border-t border-border-subtle"></div>
					<ul class="mt-4 space-y-2 text-sm text-ink-600">
						<li class="flex items-start gap-2">
							<Check class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Teljes alkalmazás</span>
						</li>
						<li class="flex items-start gap-2">
							<Server class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>500 MB tárhely</span>
						</li>
						<li class="flex items-start gap-2">
							<Heart class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Alap támogatás</span>
						</li>
						<li class="flex items-start gap-2">
							<Award class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Plus jelvény <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<HeartHandshake class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Fejlesztés támogatása <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<Sparkles class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Korai hozzáférés <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<Palette class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Profil díszítések <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<Snowflake class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Szezonális díszítések <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<Download class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>Évfordulós exportok <span class="text-ink-400">—</span></span>
						</li>
						<li class="flex items-start gap-2">
							<Wand class="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
							<span>AI randi generálás **</span>
						</li>
					</ul>

					<div class="mt-auto pt-8">
						<AnimatedButton
							href={data.primaryHref}
							class="w-full group [&>span]:whitespace-normal [&>span]:break-words [&>svg]:transition-transform group-hover:[&>svg]:translate-x-1"
							icon={ArrowRight}
							iconPosition="right"
						>
							Ingyenes kezdés
						</AnimatedButton>
					</div>
				</AnimatedCard>

				<!-- Plus (recommended) -->
				<AnimatedCard
					hoverLift
					padding="lg"
					class="relative flex h-full flex-col md:order-2 md:scale-[1.05] ring-2 ring-blush-500 shadow-[0_0_50px_-10px_rgba(232,116,158,0.55)] transition-all duration-500 hover:scale-\[1.08\]"
				>
					<span
						class="absolute -top-3 right-6 inline-flex items-center rounded-full bg-gradient-to-b from-blush-500 to-blush-600 px-3 py-1 text-xs font-semibold tracking-wide text-white shadow-soft"
					>
						Ajánlott
					</span>

					<div class="flex items-start gap-4">
						<span
							class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700"
						>
							<Sparkles class="h-5 w-5" aria-hidden="true" />
						</span>
						<div>
							<h3 class="font-serif text-xl text-ink-900">Plus</h3>
							<p class="mt-1 text-sm leading-relaxed text-ink-600">
								Egy kis extra szeretet a Togetherlynek – több tárhely, különleges extrák és még sok
								más!
							</p>
						</div>
					</div>

					<div class="mt-6">
						<p class="font-serif text-4xl text-ink-900">{formatHuf(plusPrice)}</p>
						<p class="mt-1 text-sm text-ink-600">
							{billing === 'monthly'
								? '/ hó · Havi számlázás'
								: '/ év · Évente kerül felszámításra'}
						</p>
						{#if billing === 'yearly'}
							<p class="mt-1 text-sm text-ink-600">Kb. 1.091 Ft / hó megfelelője</p>
							<p class="mt-1 text-sm font-medium text-blush-600">
								{SAVINGS_PERCENT}%-kal olcsóbb, mint a havi
							</p>
						{/if}
					</div>

					<div class="my-4 border-t border-border-subtle"></div>
					<ul class="mt-4 space-y-2 text-sm text-ink-600">
						<li class="flex items-start gap-2">
							<Check class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Teljes alkalmazás</span>
						</li>
						<li class="flex items-start gap-2">
							<Server class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>5 GB tárhely</span>
						</li>
						<li class="flex items-start gap-2">
							<Heart class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Elsőbbségi támogatás</span>
						</li>
						<li class="flex items-start gap-2">
							<Award class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Plus jelvény</span>
						</li>
						<li class="flex items-start gap-2">
							<HeartHandshake class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Fejlesztés támogatása</span>
						</li>
						<li class="flex items-start gap-2">
							<Sparkles class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Korai hozzáférés</span>
						</li>
						<li class="flex items-start gap-2">
							<Palette class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Profil díszítések</span>
						</li>
						<li class="flex items-start gap-2">
							<Snowflake class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Szezonális díszítések</span>
						</li>
						<li class="flex items-start gap-2">
							<Download class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>Évfordulós exportok</span>
						</li>
						<li class="flex items-start gap-2">
							<Wand class="mt-0.5 h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
							<span>AI randi generálás **</span>
						</li>
					</ul>

					<div class="mt-auto pt-8">
						<AnimatedButton
							href="/dashboard/billing"
							disabled={!data.plusEnabled}
							class="w-full shadow-glow group [&>span]:whitespace-pre-line [&>span]:break-words [&>svg]:transition-transform group-hover:[&>svg]:translate-x-1"
							icon={HeartHandshake}
							iconPosition="left"
						>
							{data.plusEnabled ? 'Togetherly Plus' : 'Togetherly Plus\n(nem elérhető)'}
						</AnimatedButton>
					</div>
				</AnimatedCard>
			</div>

			<p class="mt-10 text-center text-xs text-ink-400">
				* Self-hosted esetén a saját AI-szolgáltató (Google Gemini API) beállítása szükséges.<br />
				** Az AI randi generálás a Google Gemini Flash API-t használja; a Google a beküldött adatokat a modelljei
				tanítására felhasználhatja.
			</p>

			<div
				class="mx-auto mt-10 max-w-3xl rounded-2xl border border-blush-200 bg-blush-50/70 px-6 py-5 text-center shadow-soft"
			>
				<p class="text-base leading-relaxed text-ink-700">
					A Togetherly soha nem zár funkciókat fizetős fal mögé. Minden pár megkapja a teljes
					alkalmazást; a Plus egyszerűen a nyílt forráskódú projekt, az azt építő fejlesztők és a
					Togetherly üzemeltetésének folyamatos költsége támogatásának módja.
				</p>
			</div>
		</section>

		<!-- What's New -->
		<div id="updates" class="relative scroll-mt-24">
			<WhatsNew />
		</div>

		<!-- CTA banner -->
		<section class="relative mx-auto max-w-3xl px-6 pb-24">
			<div
				class="rounded-3xl bg-gradient-to-br from-blush-50 to-blush-100 px-8 py-14 text-center shadow-card"
			>
				<h2 class="mb-3 font-serif text-2xl text-ink-900 sm:text-3xl">Készen álltok?</h2>
				<p class="mb-8 text-ink-600">
					Hozzátok létre a közös tereteket, és kezdjétek el a közös tervezést még ma.
				</p>
				<AnimatedButton href={data.primaryHref} size="lg" icon={Heart}
					>{data.primaryLabel}</AnimatedButton
				>
			</div>
		</section>

		<Footer />
	</div>
</div>
