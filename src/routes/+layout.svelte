<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.png';
	import { onNavigate } from '$app/navigation';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';

	let { children } = $props();

	$effect(() => {
		motionPreference.init();
	});

	onNavigate((navigation) => {
		if (motionPreference.reduced || !document.startViewTransition) return;

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
<ToastContainer />
