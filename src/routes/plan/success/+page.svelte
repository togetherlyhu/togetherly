<script lang="ts">
	import { onMount } from 'svelte';
	import {
		House,
		Check,
		MapPin,
		UtensilsCrossed,
		Shirt,
		MessageCircle,
		LayoutDashboard
	} from 'lucide-svelte';
	import type { PageData } from './$types';
	import Confetti from '$lib/components/animations/Confetti.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import SummaryCard from '$lib/components/planner/SummaryCard.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import { popIn } from '$lib/motion/transitions';

	let { data }: { data: PageData } = $props();

	let confettiTrigger = $state(0);

	onMount(() => {
		confettiTrigger = 1;
	});
</script>

<svelte:head>
	<title>Randi eltervezve ♥ — Togetherly</title>
</svelte:head>

<div class="relative flex min-h-[100svh] flex-col overflow-hidden">
	<FloatingHeart count={8} mode="ambient" />
	<Confetti trigger={confettiTrigger} />

	<main class="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
		<div class="w-full max-w-2xl space-y-6">
			<div class="space-y-2 text-center" in:popIn={{ duration: 600 }}>
				<span
					class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
				>
					<Check class="h-8 w-8" strokeWidth={2.5} />
				</span>
				<h1 class="font-serif text-3xl text-ink-900 sm:text-4xl">Kész is van! ♥</h1>
				<p class="text-ink-600">
					A randiterv elkészült, a naptárban is ott figyel, az emailben is megtaláljátok. Nincs más
					dolgotok, csak gyönyörűen megjelenni. ♥
				</p>
			</div>

			<div in:popIn={{ duration: 600, delay: 150 }}>
				<SummaryCard
					title={data.plan.title}
					dateTypeLabel={data.plan.dateType}
					moodLabel={data.plan.mood}
					dateLabel={data.plan.date}
					timeLabel={data.plan.time}
					budgetLabel={data.plan.budget}
				/>
			</div>

			<div class="grid gap-4 sm:grid-cols-2" in:popIn={{ duration: 600, delay: 300 }}>
				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
						>
							<MapPin class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-ink-900">Helyszín</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Fedél alatt / kint</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.indoorOutdoor}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Időjárás</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.weather}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Utazási idő</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.travelDistance}</dd>
						</div>
					</dl>
				</AnimatedCard>

				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
						>
							<UtensilsCrossed class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-ink-900">Étel és büdzsé</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Konyha</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.food}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Keret</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.budget}</dd>
						</div>
					</dl>
				</AnimatedCard>

				<AnimatedCard padding="md">
					<div class="flex items-center gap-2.5">
						<span
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
						>
							<Shirt class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-ink-900">Stílus</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Öltözék</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.dressCode}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Meglepetés</dt>
							<dd class="text-right font-medium text-ink-900">{data.plan.surpriseLevel}</dd>
						</div>
					</dl>
				</AnimatedCard>

				{#if data.plan.notes}
					<AnimatedCard padding="md">
						<div class="flex items-center gap-2.5">
							<span
								class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
							>
								<MessageCircle class="h-4 w-4" aria-hidden="true" />
							</span>
							<h3 class="font-serif text-lg text-ink-900">Megjegyzés</h3>
						</div>
						<p class="mt-3 text-sm text-ink-600 italic">{data.plan.notes}</p>
					</AnimatedCard>
				{/if}
			</div>

			<div class="flex justify-center gap-3 pt-4" in:popIn={{ duration: 600, delay: 450 }}>
				<AnimatedButton href="/dashboard" icon={LayoutDashboard} iconPosition="left" size="lg">
					Kezelőpult
				</AnimatedButton>
				<AnimatedButton href="/" variant="secondary" icon={House} iconPosition="left" size="lg">
					Főoldal
				</AnimatedButton>
			</div>
		</div>
	</main>
</div>
