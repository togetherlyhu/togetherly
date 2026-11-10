<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { Users, Heart, Calendar, BookOpen, FolderOpen } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const maxReg = $derived(Math.max(...data.registrationTrend.map((d) => Number(d.value)), 1));
	const maxCouple = $derived(Math.max(...data.coupleTrend.map((d) => Number(d.value)), 1));

	function setRange(range: string) {
		const url = new URL($page.url);
		url.searchParams.set('range', range);
		goto(url.toString());
	}
</script>

<svelte:head>
	<title>Analitika — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="font-serif text-3xl text-text-primary">Analitika</h1>

	<div class="flex gap-2">
		{#each ['7', '30', '90'] as range (range)}
			<button
				class="rounded-lg border px-3 py-1.5 text-sm {data.range === range
					? 'border-status-planned bg-status-planned-muted text-status-planned'
					: 'border-border-subtle text-text-secondary'}"
				onclick={() => setRange(range)}
			>
				{range} nap
			</button>
		{/each}
	</div>

	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
		{#each [{ label: 'Felhasználók', value: data.totals.users, icon: Users }, { label: 'Párok', value: data.totals.couples, icon: Heart }, { label: 'Randik', value: data.totals.dates, icon: Calendar }, { label: 'Emlékek', value: data.totals.memories, icon: BookOpen }, { label: 'Fájlok', value: data.totals.files, icon: FolderOpen }] as stat (stat.label)}
			<AnimatedCard>
				<div class="flex items-center gap-3">
					<stat.icon class="h-5 w-5 text-status-planned" />
					<div>
						<p class="text-xs text-text-muted">{stat.label}</p>
						<p class="font-serif text-xl text-text-primary">{stat.value}</p>
					</div>
				</div>
			</AnimatedCard>
		{/each}
	</div>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-4 font-serif text-xl text-text-primary">Regisztrációk (7 nap)</h2>
			<div class="flex items-end gap-2 h-40">
				{#each data.registrationTrend as point (point.day)}
					<div class="flex flex-1 flex-col items-center gap-1">
						<div
							class="w-full rounded-t bg-status-planned transition-all"
							style="height: {(Number(point.value) / maxReg) * 100}%"
						></div>
						<span class="text-[10px] text-text-muted">{point.day.slice(5)}</span>
					</div>
				{/each}
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-4 font-serif text-xl text-text-primary">Párok (7 nap)</h2>
			<div class="flex items-end gap-2 h-40">
				{#each data.coupleTrend as point (point.day)}
					<div class="flex flex-1 flex-col items-center gap-1">
						<div
							class="w-full rounded-t bg-status-completed transition-all"
							style="height: {(Number(point.value) / maxCouple) * 100}%"
						></div>
						<span class="text-[10px] text-text-muted">{point.day.slice(5)}</span>
					</div>
				{/each}
			</div>
		</AnimatedCard>
	</div>
</div>
