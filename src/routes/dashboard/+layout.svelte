<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import TopNav from '$lib/components/navigation/TopNav.svelte';
	import BottomTabBar from '$lib/components/navigation/BottomTabBar.svelte';
	import UploadTrigger from '$lib/components/upload/UploadTrigger.svelte';
	import UploadDrawer from '$lib/components/upload/UploadDrawer.svelte';
	import UploadProgressPill from '$lib/components/upload/UploadProgressPill.svelte';
	import { resumePersistedUploads, onFilesChanged } from '$lib/client/upload';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let uploadDrawerOpen = $state(false);
	let mounted = $state(false);

	onMount(() => {
		resumePersistedUploads();
		mounted = true;
	});

	$effect(() => {
		if (mounted) {
			$onFilesChanged;
			invalidateAll();
		}
	});
</script>

<TopNav isAdmin={data.isAdmin} />
{@render children()}
<BottomTabBar isAdmin={data.isAdmin} />
<UploadTrigger onclick={() => (uploadDrawerOpen = true)} />
<UploadDrawer bind:open={uploadDrawerOpen} />
<UploadProgressPill onclick={() => (uploadDrawerOpen = true)} />
