<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.png';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';

	let { children } = $props();

	$effect(() => {
		motionPreference.init();
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
<ToastContainer />
