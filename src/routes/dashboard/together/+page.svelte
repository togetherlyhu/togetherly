<script lang="ts">
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import ChristmasExperiences from '$lib/components/christmas/ChristmasExperiences.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>{data.seasonal ? 'Karácsonyi élmények' : 'Együtt'} — Togetherly</title>
</svelte:head>

<div class="page min-h-screen px-4 pb-28 pt-6 md:px-6 md:pb-10">
	<div class="mx-auto max-w-6xl">
		<Breadcrumb
			items={[
				{ label: 'Kezdőlap', href: '/dashboard' },
				{ label: 'Együtt', href: '/dashboard/together' },
				...(data.seasonal ? [{ label: 'Karácsonyi élmények' }] : [])
			]}
		/>
		<PageHeader
			title={data.seasonal ? 'Karácsonyi élmények' : 'Együtt'}
			subtitle={data.seasonal
				? 'Őrizzétek meg és éljétek át újra a közös ünnepi pillanatokat.'
				: 'Apró gesztusok, közös kihívások és kedves üzenetek.'}
		/>
		<ChristmasExperiences
			participants={data.participants}
			participantId={data.participantId}
			seasonal={data.seasonal}
			seasonalAvailable={data.christmasActive}
		/>
	</div>
</div>
