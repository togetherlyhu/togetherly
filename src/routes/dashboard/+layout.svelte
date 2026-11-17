<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { cubicOut } from 'svelte/easing';
	import { fade, fly } from 'svelte/transition';
	import type { Snippet } from 'svelte';
	import TopNav from '$lib/components/navigation/TopNav.svelte';
	import BottomTabBar from '$lib/components/navigation/BottomTabBar.svelte';
	import UploadDrawer from '$lib/components/upload/UploadDrawer.svelte';
	import UploadProgressPill from '$lib/components/upload/UploadProgressPill.svelte';
	import { resumePersistedUploads, onFilesChanged } from '$lib/client/upload';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let uploadDrawerOpen = $state(false);
	let mounted = $state(false);
	let reducedMotion = $state(false);
	const tabPaths = new Set(['/dashboard', '/dashboard/calendar', '/plan', '/dashboard/gallery']);
	const tabTransitionKey = $derived(tabPaths.has(page.url.pathname) ? page.url.pathname : null);

	onMount(() => {
		resumePersistedUploads();
		mounted = true;
		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = motionPreference.matches;
		const updateMotionPreference = (event: MediaQueryListEvent) => {
			reducedMotion = event.matches;
		};
		motionPreference.addEventListener('change', updateMotionPreference);
		return () => motionPreference.removeEventListener('change', updateMotionPreference);
	});

	$effect(() => {
		if (mounted && $onFilesChanged >= 0) {
			invalidateAll();
		}
	});
</script>

<TopNav isAdmin={data.isAdmin} hasPlus={data.hasPlus} />
{#if tabTransitionKey}
	{#key tabTransitionKey}
		<div
			class="dashboard-route-content"
			in:fly={{ y: 8, duration: reducedMotion ? 0 : 180, easing: cubicOut }}
			out:fade={{ duration: reducedMotion ? 0 : 90 }}
		>
			{@render children()}
		</div>
	{/key}
{:else}
	<div class="dashboard-route-content">
		{@render children()}
	</div>
{/if}
<footer class="py-3 pb-24 text-center text-[0.7rem] text-text-muted/60 md:pb-3">
	<span>© 2026 Togetherly · </span>
	<a
		href={data.versionUrl}
		target="_blank"
		rel="noopener noreferrer"
		title="Changelog megnyitása"
		class="transition-colors hover:text-text-primary hover:underline"
	>
		v{data.version}
	</a>
	{#if data.hasUpdate}
		<a href={data.updateUrl ?? '/changelog'} target="_blank" rel="noopener noreferrer" class="ml-2 font-medium text-accent hover:underline">• Új frissítés elérhető</a>
	{/if}
</footer>

<BottomTabBar isAdmin={data.isAdmin} />
<UploadDrawer bind:open={uploadDrawerOpen} />
<UploadProgressPill onclick={() => (uploadDrawerOpen = true)} />

<style>
	.dashboard-route-content {
		min-width: 0;
	}
</style>
