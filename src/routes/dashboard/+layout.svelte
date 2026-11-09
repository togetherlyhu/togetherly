<script lang="ts">
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import BottomNav from '$lib/components/navigation/BottomNav.svelte';
	import UploadTrigger from '$lib/components/upload/UploadTrigger.svelte';
	import UploadDrawer from '$lib/components/upload/UploadDrawer.svelte';
	import { resumePersistedUploads, onFilesChanged } from '$lib/client/upload';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const activeTab = $derived.by(() => {
		const path = page.url.pathname;
		if (path.includes('/calendar')) return 'calendar';
		if (path.includes('/gallery')) return 'gallery';
		if (path.includes('/settings')) return 'settings';
		return 'home';
	});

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

{@render children()}

<BottomNav {activeTab} isAdmin={data.isAdmin} />
<UploadTrigger onclick={() => (uploadDrawerOpen = true)} />
<UploadDrawer bind:open={uploadDrawerOpen} />
