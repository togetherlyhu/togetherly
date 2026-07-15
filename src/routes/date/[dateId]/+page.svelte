<script lang="ts">
	import {
		Check,
		MapPin,
		UtensilsCrossed,
		Shirt,
		MessageCircle,
		Heart
	} from 'lucide-svelte';
	import type { PageData } from './$types';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import SummaryCard from '$lib/components/planner/SummaryCard.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { popIn } from '$lib/motion/transitions';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.date.title} — Togetherly</title>
</svelte:head>

<div class="relative flex min-h-[100svh] flex-col overflow-hidden">
	<FloatingHeart count={6} mode="ambient" />

	<main class="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
		<div class="w-full max-w-2xl space-y-6">
			<div class="space-y-2 text-center" in:popIn={{ duration: 600 }}>
				<span
					class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
				>
					<Heart class="h-8 w-8" strokeWidth={2} />
				</span>
				<h1 class="font-serif text-3xl text-ink-900 sm:text-4xl">{data.date.title}</h1>
				<p class="text-ink-600">Itt a randitervetek. ♥</p>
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
							class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
						>
							<MapPin class="h-4 w-4" aria-hidden="true" />
						</span>
						<h3 class="font-serif text-lg text-ink-900">Helyszín</h3>
					</div>
					<dl class="mt-3 grid gap-1.5">
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Fedél alatt / kint</dt>
							<dd class="text-right font-medium text-ink-900">{data.date.indoorOutdoor}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Időjárás</dt>
							<dd class="text-right font-medium text-ink-900">{data.date.weather}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Utazási idő</dt>
							<dd class="text-right font-medium text-ink-900">{data.date.travelDistance}</dd>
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
							<dd class="text-right font-medium text-ink-900">{data.date.food}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Keret</dt>
							<dd class="text-right font-medium text-ink-900">{data.date.budget}</dd>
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
							<dd class="text-right font-medium text-ink-900">{data.date.dressCode}</dd>
						</div>
						<div class="flex items-baseline justify-between gap-4 text-sm">
							<dt class="text-ink-400">Meglepetés</dt>
							<dd class="text-right font-medium text-ink-900">{data.date.surpriseLevel}</dd>
						</div>
					</dl>
				</AnimatedCard>

				{#if data.date.notes}
					<AnimatedCard padding="md">
						<div class="flex items-center gap-2.5">
							<span
								class="flex h-9 w-9 items-center justify-center rounded-xl bg-blush-100 text-blush-700"
							>
								<MessageCircle class="h-4 w-4" aria-hidden="true" />
							</span>
							<h3 class="font-serif text-lg text-ink-900">Megjegyzés</h3>
						</div>
						<p class="mt-3 text-sm text-ink-600 italic">{data.date.notes}</p>
					</AnimatedCard>
				{/if}
			</div>

			<p class="text-center text-xs text-ink-400" in:popIn={{ duration: 600, delay: 450 }}>
				Készítette ♥ <a href="/" class="text-blush-500 underline hover:text-blush-600">Togetherly</a>
			</p>
		</div>
	</main>
</div>
