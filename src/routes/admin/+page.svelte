<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import {
		Heart,
		Users,
		Calendar,
		BookOpen,
		RefreshCw,
		AlertTriangle,
		AlertCircle,
		Shield,
		FileWarning
	} from 'lucide-svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let refreshing = $state(false);

	const statCards = $derived([
		{
			label: 'Párok',
			value: data.stats.couples,
			icon: Heart,
			color: 'bg-blush-100 text-blush-700',
			href: '/admin/couples'
		},
		{
			label: 'Felhasználók',
			value: data.stats.participants,
			icon: Users,
			color: 'bg-blue-100 text-blue-700',
			href: '/admin/participants'
		},
		{
			label: 'Randik',
			value: data.stats.dates,
			icon: Calendar,
			color: 'bg-green-100 text-green-700',
			href: '/admin/dates'
		},
		{
			label: 'Emlékek',
			value: data.stats.memories,
			icon: BookOpen,
			color: 'bg-amber-100 text-amber-700',
			href: '/admin/memories'
		}
	]);

	const logWidgets = $derived([
		{
			label: 'Hibák ma',
			value: data.stats.errorsToday,
			icon: AlertTriangle,
			color: 'bg-red-100 text-red-700',
			href: '/admin/logs?level=ERROR'
		},
		{
			label: 'Kritikus hibák',
			value: data.stats.criticalErrors,
			icon: AlertCircle,
			color: 'bg-red-200 text-red-900',
			href: '/admin/logs?level=CRITICAL'
		},
		{
			label: 'Figyelmeztetések',
			value: data.stats.warnings,
			icon: FileWarning,
			color: 'bg-amber-100 text-amber-700',
			href: '/admin/logs?level=WARNING'
		},
		{
			label: 'Megoldatlan hibák',
			value: data.stats.unresolvedErrors,
			icon: Shield,
			color: 'bg-orange-100 text-orange-700',
			href: '/admin/logs?resolved=false'
		}
	]);

	function levelVariant(level: string) {
		switch (level) {
			case 'INFO':
				return 'info';
			case 'SUCCESS':
				return 'success';
			case 'WARNING':
				return 'warning';
			case 'ERROR':
				return 'error';
			case 'CRITICAL':
				return 'critical';
			case 'AUDIT':
				return 'audit';
			default:
				return 'info';
		}
	}

	function formatTime(date: Date | string) {
		return new Date(date).toLocaleString('hu-HU', {
			hour: '2-digit',
			minute: '2-digit'
		});
	}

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
		{#each statCards as stat (stat.label)}
			<a href={stat.href} class="stat-link">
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
			</a>
		{/each}
	</div>

	<h2 class="font-serif text-xl text-ink-900">Naplózás</h2>

	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		{#each logWidgets as widget (widget.label)}
			<a href={widget.href} class="stat-link">
				<AnimatedCard>
					<div class="flex items-center gap-4">
						<div
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full {widget.color}"
						>
							<widget.icon class="h-5 w-5" />
						</div>
						<div class="min-w-0 flex-1">
							<p class="truncate text-xs text-ink-400">{widget.label}</p>
							<p class="font-serif text-xl text-ink-900">{widget.value}</p>
						</div>
					</div>
				</AnimatedCard>
			</a>
		{/each}
	</div>

	<div class="grid gap-6 sm:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Gyors hozzáférés</h2>
			<div class="flex flex-col gap-2">
				<a href="/admin/couples" class="admin-link">Párok kezelése →</a>
				<a href="/admin/participants" class="admin-link">Felhasználók kezelése →</a>
				<a href="/admin/dates" class="admin-link">Randik kezelése →</a>
				<a href="/admin/logs" class="admin-link">Naplók →</a>
				<a href="/admin/notifications" class="admin-link">Értesítések →</a>
				<a href="/admin/settings" class="admin-link">Beállítások →</a>
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-ink-900">Legutóbbi tevékenység</h2>
			{#if data.recentLogs.length === 0}
				<p class="text-sm text-ink-400">Még nincs naplóbejegyzés.</p>
			{:else}
				<div class="space-y-2">
					{#each data.recentLogs as log (log.createdAt)}
						<a href="/admin/logs?logId={log.id}" class="recent-log-item">
							<Badge variant={levelVariant(log.level)} label={log.level} />
							<span class="flex-1 truncate text-sm text-ink-600">{log.event}</span>
							<span class="text-xs text-ink-400">{formatTime(log.createdAt)}</span>
						</a>
					{/each}
				</div>
			{/if}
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
	.stat-link {
		text-decoration: none;
		transition: transform 0.2s;
	}
	.stat-link:hover {
		transform: translateY(-2px);
	}

	.admin-link {
		display: block;
		padding: 0.5rem 0.75rem;
		border-radius: 8px;
		font-size: 0.9rem;
		color: var(--text-secondary);
		text-decoration: none;
		transition: all 0.2s;
	}
	.admin-link:hover {
		background: var(--border-muted);
		color: var(--color-blush-600);
	}

	.recent-log-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.375rem 0.5rem;
		border-radius: 8px;
		text-decoration: none;
		transition: background 0.15s;
	}
	.recent-log-item:hover {
		background: var(--border-muted);
	}
</style>
