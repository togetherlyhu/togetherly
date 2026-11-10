<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import { Database, HardDrive, RefreshCw } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let runningCleanup = $state(false);
	let cleanupResult = $state<Record<string, number> | null>(null);

	async function runCleanup() {
		runningCleanup = true;
		try {
			const res = await fetch('/api/admin/cleanup', { method: 'POST' });
			if (res.ok) cleanupResult = await res.json();
		} finally {
			runningCleanup = false;
			await invalidateAll();
		}
	}

	const statusColor = (status: string) =>
		status === 'ok' ? 'text-status-completed' : 'text-status-cancelled';
</script>

<svelte:head>
	<title>Rendszerállapot — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="font-serif text-3xl text-text-primary">Rendszerállapot</h1>
		<AnimatedButton variant="secondary" onclick={runCleanup} disabled={runningCleanup}>
			<RefreshCw class="h-4 w-4 {runningCleanup ? 'animate-spin' : ''}" />
			<span>Takarítás futtatása</span>
		</AnimatedButton>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		{#each Object.entries((data.health.checks ?? {}) as Record<string, { status: string; message?: string }>) as [name, check] (name)}
			<AnimatedCard>
				<div class="flex items-center gap-4">
					<div class="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2">
						{#if name === 'database'}
							<Database class="h-5 w-5" />
						{:else}
							<HardDrive class="h-5 w-5" />
						{/if}
					</div>
					<div class="min-w-0 flex-1">
						<p class="text-sm text-text-muted">{name === 'database' ? 'Adatbázis' : 'Tárhely'}</p>
						<p class="font-medium {statusColor(check.status)}">
							{check.status === 'ok' ? 'Működik' : 'Hiba'}
						</p>
						{#if check.message}
							<p class="text-xs text-text-muted">{check.message}</p>
						{/if}
					</div>
				</div>
			</AnimatedCard>
		{/each}
	</div>

	<AnimatedCard>
		<h2 class="mb-3 font-serif text-xl text-text-primary">Állapot összefoglaló</h2>
		<p class="text-sm text-text-secondary">
			Összesített állapot: <span class="font-medium {statusColor(data.health.status)}"
				>{data.health.status}</span
			>
		</p>
		<p class="mt-1 text-xs text-text-muted">
			Utolsó ellenőrzés: {new Date(data.health.timestamp).toLocaleString('hu-HU')}
		</p>
	</AnimatedCard>

	{#if cleanupResult}
		<AnimatedCard>
			<h2 class="mb-3 font-serif text-xl text-text-primary">Takarítás eredménye</h2>
			<div class="space-y-1 text-sm text-text-secondary">
				<p>Lejárt feltöltési munkamenetek: {cleanupResult.expiredSessions}</p>
				<p>Lejárt lomtár elemek: {cleanupResult.expiredTrash}</p>
				<p>Elakadt feldolgozások: {cleanupResult.staleProcessing}</p>
			</div>
		</AnimatedCard>
	{/if}
</div>
