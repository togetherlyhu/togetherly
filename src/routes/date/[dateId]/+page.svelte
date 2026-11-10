<script lang="ts">
	import { MapPin, UtensilsCrossed, Shirt, MessageCircle } from 'lucide-svelte';
	import type { PageData } from './$types';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import SummaryCard from '$lib/components/planner/SummaryCard.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { popIn } from '$lib/motion/transitions';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.date.title} — Togetherly</title>
	<meta
		name="description"
		content={`Randiterv: ${data.date.title}. Tervezzetek együtt randikat a Togetherly-vel.`}
	/>
	<meta property="og:title" content={`${data.date.title} — Togetherly`} />
	<meta property="og:description" content={`Randiterv: ${data.date.title}.`} />
	<meta property="og:type" content="website" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="relative flex min-h-[100svh] flex-col overflow-hidden">
	<FloatingHeart count={6} mode="ambient" />

	<main class="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
		<div class="w-full max-w-2xl space-y-6">
			<div class="space-y-2 text-center" in:popIn={{ duration: 600 }}>
				<div class="mx-auto">
					<Logo size="lg" />
				</div>
				<h1 class="font-serif text-3xl text-text-primary sm:text-4xl">{data.date.title}</h1>
				<p class="text-text-secondary">Itt a randitervetek. ♥</p>
			</div>

			<div in:popIn={{ duration: 600, delay: 150 }}>
				<SummaryCard
					dateTypeLabel={data.date.dateType}
					moodLabel={data.date.mood}
					dateLabel={data.date.date}
					timeLabel={data.date.time}
					budgetLabel={data.date.budget}
				/>
			</div>

			<div class="grid gap-4 sm:grid-cols-2" in:popIn={{ duration: 600, delay: 300 }}>
				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-status-planned-muted text-status-planned"
						>
							<MapPin class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-text-primary">Helyszín</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Fedél alatt / kint</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.indoorOutdoor}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Időjárás</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.weather}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Utazási idő</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.travelDistance}</dd>
						</div>
					</dl>
				</AnimatedCard>

				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-status-planned-muted text-status-planned"
						>
							<UtensilsCrossed class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-text-primary">Étel és büdzsé</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Konyha</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.food}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Keret</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.budget}</dd>
						</div>
					</dl>
				</AnimatedCard>

				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-status-planned-muted text-status-planned"
						>
							<Shirt class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-text-primary">Stílus</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Öltözék</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.dressCode}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-text-muted">Meglepetés</dt>
							<dd class="text-right font-medium text-text-primary">{data.date.surpriseLevel}</dd>
						</div>
					</dl>
				</AnimatedCard>

				{#if data.date.notes}
					<AnimatedCard padding="md">
						<div class="flex items-center gap-2.5">
							<span
								class="flex h-9 w-9 items-center justify-center rounded-xl bg-status-planned-muted text-status-planned"
							>
								<MessageCircle class="h-4 w-4" aria-hidden="true" />
							</span>
							<h3 class="font-serif text-lg text-text-primary">Megjegyzés</h3>
						</div>
						<p class="mt-3 text-sm text-text-secondary italic">{data.date.notes}</p>
					</AnimatedCard>
				{/if}
			</div>

			<p class="text-center text-xs text-text-muted" in:popIn={{ duration: 600, delay: 450 }}>
				Készítette ♥ <a href="/" class="text-status-planned underline hover:text-status-idea"
					>Togetherly</a
				>
			</p>
		</div>
	</main>
</div>
