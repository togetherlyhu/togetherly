<script lang="ts">
	import { CalendarDays, Lightbulb, CheckCircle2, List, Plus } from 'lucide-svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
	import { todayIsoDate } from '$lib/utils/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const today = todayIsoDate();
	const tabs = [
		{ key: 'upcoming', label: 'Közelgő', icon: CalendarDays },
		{ key: 'ideas', label: 'Ötletek', icon: Lightbulb },
		{ key: 'completed', label: 'Megvalósítva', icon: CheckCircle2 },
		{ key: 'all', label: 'Mind', icon: List }
	] as const;

	const counts = $derived({
		upcoming: data.dates.filter((date) => date.status === 'planned' && date.preferredDate >= today)
			.length,
		ideas: data.dates.filter((date) => date.status === 'idea').length,
		completed: data.dates.filter((date) => date.status === 'completed').length,
		all: data.dates.length
	});

	const visibleDates = $derived.by(() => {
		const filtered = data.dates.filter((date) => {
			if (data.view === 'upcoming') {
				return date.status === 'planned' && date.preferredDate >= today;
			}
			if (data.view === 'ideas') return date.status === 'idea';
			if (data.view === 'completed') return date.status === 'completed';
			return true;
		});

		return filtered.sort((a, b) => {
			if (data.view === 'ideas') return b.createdAt.getTime() - a.createdAt.getTime();
			if (data.view === 'completed') return b.preferredDate.localeCompare(a.preferredDate);
			return a.preferredDate.localeCompare(b.preferredDate);
		});
	});

	const heading = $derived(tabs.find((tab) => tab.key === data.view)?.label ?? 'Közös tervek');
</script>

<svelte:head>
	<title>Közös tervek — Togetherly</title>
</svelte:head>

<div class="page min-h-screen px-4 pb-28 pt-6 md:px-6 md:pb-10">
	<div class="mx-auto max-w-4xl">
		<Breadcrumb items={[{ label: 'Kezdőlap', href: '/dashboard' }, { label: 'Közös tervek' }]} />
		<PageHeader title="Közös tervek" subtitle="Ötletek, közelgő programok és közös emlékek." />

		<div class="mb-5 flex flex-wrap gap-2">
			<AnimatedButton href="/plan" variant="primary" size="sm">
				<Plus class="h-4 w-4" />
				Új terv
			</AnimatedButton>
			<AnimatedButton href="/dashboard/calendar" variant="secondary" size="sm">
				<CalendarDays class="h-4 w-4" />
				Naptár
			</AnimatedButton>
		</div>

		<nav class="mb-5 flex flex-wrap gap-2" aria-label="Tervtípus">
			{#each tabs as tab (tab.key)}
				<a
					href="/dashboard/plans?view={tab.key}"
					aria-current={data.view === tab.key ? 'page' : undefined}
					class="inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors {data.view ===
					tab.key
						? 'border-accent bg-accent-muted text-accent'
						: 'border-border-subtle bg-surface-1 text-text-secondary hover:bg-surface-2'}"
				>
					<tab.icon class="h-4 w-4" />
					{tab.label}
					<span class="text-xs opacity-70">{counts[tab.key]}</span>
				</a>
			{/each}
		</nav>

		<section aria-labelledby="plans-heading">
			<h2 id="plans-heading" class="sr-only">{heading}</h2>
			{#if visibleDates.length}
				<div class="grid gap-3">
					{#each visibleDates as date (date.id)}
						<a
							href="/dashboard/dates/{date.id}"
							class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
						>
							<AnimatedCard>
								<div class="flex flex-wrap items-center justify-between gap-3">
									<div class="min-w-0">
										<h3 class="truncate font-semibold text-text-primary">
											{date.title || 'Közös program'}
										</h3>
										<p class="mt-1 text-sm text-text-secondary">
											{new Date(`${date.preferredDate}T00:00:00`).toLocaleDateString('hu-HU', {
												year: 'numeric',
												month: 'long',
												day: 'numeric'
											})}
											{#if date.preferredTimeExact}
												· {date.preferredTimeExact}
											{/if}
										</p>
									</div>
									<StatusBadge status={date.status} />
								</div>
							</AnimatedCard>
						</a>
					{/each}
				</div>
			{:else}
				<EmptyState
					title={data.view === 'ideas'
						? 'Még nincsenek ötletek'
						: data.view === 'completed'
							? 'Még nincs közös emlék ezen a listán'
							: 'Nincs közelgő program'}
					description="Tervezzetek meg egy új közös programot, vagy böngésszétek a naptáratokat."
				>
					<AnimatedButton href="/plan" variant="primary" size="sm">
						<Plus class="h-4 w-4" />
						Új terv
					</AnimatedButton>
				</EmptyState>
			{/if}
		</section>
	</div>
</div>
