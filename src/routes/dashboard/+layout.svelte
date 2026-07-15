<script lang="ts">
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import BottomNav from '$lib/components/navigation/BottomNav.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const activeTab = $derived(
		page.url.pathname.includes('/calendar') ? 'calendar' : 'home'
	);
</script>

{@render children()}

<BottomNav {activeTab} isAdmin={data.isAdmin} />
