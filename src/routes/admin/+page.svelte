<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import {
		Heart,
		Users,
		Calendar,
		BookOpen,
		Mail,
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
			color: 'bg-status-planned-muted text-status-planned',
			href: '/admin/couples'
		},
		{
			label: 'Felhasználók',
			value: data.stats.participants,
			icon: Users,
			color: 'bg-status-planned-muted text-status-planned',
			href: '/admin/participants'
		},
		{
			label: 'Randik',
			value: data.stats.dates,
			icon: Calendar,
			color: 'bg-status-completed-muted text-status-completed',
			href: '/admin/dates'
		},
		{
			label: 'Emlékek',
			value: data.stats.memories,
			icon: BookOpen,
			color: 'bg-status-idea-muted text-status-idea',
			href: '/admin/memories'
		},
		{
			label: 'Függő meghívók',
			value: data.stats.pendingInvitations,
			icon: Mail,
			color: 'bg-status-idea-muted text-status-idea',
			href: '/admin/invitations'
		}
	]);

	const maxReg = $derived(Math.max(...data.registrationTrend.map((d) => d.value), 1));

	const logWidgets = $derived([
		{
			label: 'Hibák ma',
			value: data.stats.errorsToday,
			icon: AlertTriangle,
			color: 'bg-status-cancelled-muted text-status-cancelled',
			href: '/admin/logs?level=ERROR'
		},
		{
			label: 'Kritikus hibák',
			value: data.stats.criticalErrors,
			icon: AlertCircle,
			color: 'bg-status-cancelled-muted text-status-cancelled',
			href: '/admin/logs?level=CRITICAL'
		},
		{
			label: 'Figyelmeztetések',
			value: data.stats.warnings,
			icon: FileWarning,
			color: 'bg-status-idea-muted text-status-idea',
			href: '/admin/logs?level=WARNING'
		},
		{
			label: 'Megoldatlan hibák',
			value: data.stats.unresolvedErrors,
			icon: Shield,
			color: 'bg-status-cancelled-muted text-status-cancelled',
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
		<h1 class="font-serif text-3xl text-text-primary">Kezelőpult</h1>
		<button
			onclick={refresh}
			disabled={refreshing}
			class="rounded-full p-2 text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned disabled:opacity-50"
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
							<p class="truncate text-sm text-text-muted">{stat.label}</p>
							<p class="font-serif text-2xl text-text-primary">{stat.value}</p>
						</div>
					</div>
				</AnimatedCard>
			</a>
		{/each}
	</div>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-4 font-serif text-xl text-text-primary">Regisztrációk (7 nap)</h2>
			<div class="flex items-end gap-2 h-32">
				{#each data.registrationTrend as point (point.day)}
					<div class="flex flex-1 flex-col items-center gap-1">
						<div
							class="w-full rounded-t bg-status-planned transition-all"
							style="height: {(point.value / maxReg) * 100}%"
						></div>
						<span class="text-[10px] text-text-muted">{point.day.slice(5)}</span>
					</div>
				{/each}
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Legutóbbi regisztrációk</h2>
			<div class="space-y-2">
				{#each data.recentParticipants as p (p.id)}
					<a href="/admin/participants/{p.id}" class="recent-log-item">
						<span class="flex-1 truncate text-sm text-text-secondary">{p.name || p.email}</span>
						<span class="text-xs text-text-muted"
							>{new Date(p.createdAt).toLocaleDateString('hu-HU')}</span
						>
					</a>
				{/each}
			</div>
		</AnimatedCard>
	</div>

	<div class="grid gap-6 lg:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Legutóbbi párok</h2>
			<div class="space-y-2">
				{#each data.recentCouples as c (c.id)}
					<a href="/admin/couples/{c.id}" class="recent-log-item">
						<span class="flex-1 truncate text-sm text-text-secondary"
							>{c.displayName || c.name || '—'}</span
						>
						<span class="text-xs text-text-muted"
							>{new Date(c.createdAt).toLocaleDateString('hu-HU')}</span
						>
					</a>
				{/each}
			</div>
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Gyors hozzáférés</h2>
			<div class="flex flex-col gap-2">
				<a href="/admin/couples" class="admin-link">Párok kezelése →</a>
				<a href="/admin/participants" class="admin-link">Felhasználók kezelése →</a>
				<a href="/admin/dates" class="admin-link">Randik kezelése →</a>
				<a href="/admin/logs" class="admin-link">Naplók →</a>
				<a href="/admin/notifications" class="admin-link">Értesítések →</a>
				<a href="/admin/settings" class="admin-link">Beállítások →</a>
			</div>
		</AnimatedCard>
	</div>

	<h2 class="font-serif text-xl text-text-primary">Naplózás</h2>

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
							<p class="truncate text-xs text-text-muted">{widget.label}</p>
							<p class="font-serif text-xl text-text-primary">{widget.value}</p>
						</div>
					</div>
				</AnimatedCard>
			</a>
		{/each}
	</div>

	<div class="grid gap-6 sm:grid-cols-2">
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Legutóbbi tevékenység</h2>
			{#if data.recentLogs.length === 0}
				<p class="text-sm text-text-muted">Még nincs naplóbejegyzés.</p>
			{:else}
				<div class="space-y-2">
					{#each data.recentLogs as log (log.createdAt)}
						<a href="/admin/logs?logId={log.id}" class="recent-log-item">
							<Badge variant={levelVariant(log.level)} label={log.level} />
							<span class="flex-1 truncate text-sm text-text-secondary">{log.event}</span>
							<span class="text-xs text-text-muted">{formatTime(log.createdAt)}</span>
						</a>
					{/each}
				</div>
			{/if}
		</AnimatedCard>

		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Statisztikák</h2>
			<div class="space-y-2 text-sm text-text-secondary">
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
