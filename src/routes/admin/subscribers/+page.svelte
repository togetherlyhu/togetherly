<script lang="ts">
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Előfizetések — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader title="Előfizetések" subtitle="Togetherly Plus előfizetések és számlázási tulajdonosok" />

	<AnimatedCard>
		{#if data.subscriptions.length === 0}
			<p class="text-sm text-text-muted">Nincsenek előfizetések.</p>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead>
						<tr class="text-left text-text-muted">
							<th class="pb-2">Tulajdonos</th>
							<th class="pb-2">Pár</th>
							<th class="pb-2">Csomag</th>
							<th class="pb-2">Állapot</th>
							<th class="pb-2">Időszak vége</th>
							<th class="pb-2">Lemondva</th>
						</tr>
					</thead>
					<tbody>
						{#each data.subscriptions as s (s.id)}
							<tr class="border-t border-border-subtle">
								<td class="py-2">
									<a href="/admin/participants/{s.ownerId}" class="text-accent hover:underline">
										{s.ownerName || '—'}
									</a>
									<div class="text-xs text-text-muted">{s.ownerEmail}</div>
								</td>
								<td class="py-2">{s.coupleName ?? '—'}</td>
								<td class="py-2">{s.plan === 'yearly' ? 'Éves' : 'Havi'}</td>
								<td class="py-2">{s.status}</td>
								<td class="py-2">
									{s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString('hu-HU') : '—'}
								</td>
								<td class="py-2">
									{s.cancelAtPeriodEnd ? 'Igen' : s.canceledAt ? 'Igen' : 'Nem'}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</AnimatedCard>
</div>