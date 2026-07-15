<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Heart, Users, Calendar, BookOpen, RefreshCw } from 'lucide-svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let refreshing = $state(false);

	const statCards = $derived([
		{
			label: 'Párok',
			value: data.stats.couples,
			icon: Heart,
			color: 'bg-blush-100 text-blush-700'
		},
		{
			label: 'Felhasználók',
			value: data.stats.participants,
			icon: Users,
			color: 'bg-blue-100 text-blue-700'
		},
		{
			label: 'Randik',
			value: data.stats.dates,
			icon: Calendar,
			color: 'bg-green-100 text-green-700'
		},
		{
			label: 'Emlékek',
			value: data.stats.memories,
			icon: BookOpen,
			color: 'bg-amber-100 text-amber-700'
		}
	]);

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		refreshing = false;
	}
</script>

<svelte:head>
	<title>Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="font-serif text-3xl text-ink-900">Kezelőpult</h1>
		<button
			onclick={refresh}
			disabled={refreshing}
			class="rounded-full p-2 text-ink-400 transition-colors hover:bg-blush-50 hover:text-blush-600 disabled:opacity-50"
		>
			<RefreshCw class="h-5 w-5 {refreshing ? 'animate-spin' : ''}" />
		</button>
	</div>

	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each statCards as stat}
			<AnimatedCard>
				<div class="flex items-center gap-4">
					<div
						class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full {stat.color}"
					>
						<stat.icon class="h-6 w-6" />
					</div>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm text-ink-400">{stat.label}</p>
						<p class="font-serif text-2xl text-ink-900">{stat.value}</p>
					</div>
				</div>
			</AnimatedCard>
		{/each}
	</div>

	<div class="grid gap-6 sm:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Gyors hozzáférés</h2>
			<div class="flex flex-col gap-2">
				<a href="/admin/couples" class="admin-link">Párok kezelése →</a>
				<a href="/admin/participants" class="admin-link">Felhasználók kezelése →</a>
				<a href="/admin/dates" class="admin-link">Randik kezelése →</a>
				<a href="/admin/settings" class="admin-link">Beállítások →</a>
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Statisztikák</h2>
			<div class="space-y-2 text-sm text-ink-600">
				<p>
					Átlagos randik páronként: {data.stats.couples > 0
						? (data.stats.dates / data.stats.couples).toFixed(1)
						: '0'}
				</p>
				<p>
					Átlagos emlékek randinként: {data.stats.dates > 0
						? (data.stats.memories / data.stats.dates).toFixed(1)
						: '0'}
				</p>
				<p>Regisztrált felhasználók: {data.stats.participants}</p>
			</div>
		</AnimatedCard>
	</div>
</div>

<style>
	.admin-link {
		display: block;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		font-size: 0.9rem;
		color: var(--color-ink-600);
		text-decoration: none;
		transition: all 0.2s;
	}
	.admin-link:hover {
		background: var(--color-blush-50);
		color: var(--color-blush-600);
	}
</style>
