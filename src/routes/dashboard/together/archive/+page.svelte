<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Ünnepi archívum — Togetherly</title>
</svelte:head>

<div class="page min-h-screen px-4 pb-28 pt-6 md:px-6 md:pb-10">
	<div class="mx-auto max-w-3xl">
		<Breadcrumb
			items={[
				{ label: 'Kezdőlap', href: '/dashboard' },
				{ label: 'Együtt', href: '/dashboard/together' },
				{ label: 'Ünnepi archívum' }
			]}
		/>
		<PageHeader
			title="Ünnepi archívum"
			subtitle="A korábbi évek elmentett fái és adventi haladása — csak megtekintésre."
		/>

		{#if data.archives.length}
			<div class="grid gap-3">
				{#each data.archives as archive (archive.year)}
					<AnimatedCard>
						<section aria-labelledby="archive-{archive.year}">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h2 id="archive-{archive.year}" class="text-lg font-semibold text-text-primary">
									Karácsony {archive.year}
								</h2>
								{#if archive.treeSaved}
									<span
										class="rounded-full bg-status-completed-muted px-3 py-1 text-xs font-medium text-status-completed"
									>
										Közös fa elmentve
									</span>
								{/if}
							</div>
							{#if archive.progress.length}
								<ul class="mt-3 space-y-2 text-sm text-text-secondary">
									{#each archive.progress as member (member.participantId)}
										<li class="flex items-center justify-between gap-3">
											<span>{member.participantName}</span>
											<span>{member.opened}/24 ablak megnyitva</span>
										</li>
									{/each}
								</ul>
							{:else}
								<p class="mt-3 text-sm text-text-secondary">
									Ehhez az évhez adventi haladás nem maradt mentve.
								</p>
							{/if}
						</section>
					</AnimatedCard>
				{/each}
			</div>
		{:else}
			<EmptyState
				title="Még nincs korábbi ünnepi archívum"
				description="Az elmentett közös fák és adventi haladás a következő évektől itt lesznek elérhetők."
			/>
		{/if}
	</div>
</div>
