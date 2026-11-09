<script lang="ts">
	import '../app.css';
	import logo from '$lib/assets/logo.png';
	import { onMount } from 'svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';
	import { initErrorCapture } from '$lib/client/errorCapture';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import { theme } from '$lib/stores/theme.svelte';

	let { children } = $props();

	$effect(() => {
		motionPreference.init();
		theme.init();
	});

	onMount(() => {
		initErrorCapture();
	});
</script>

<svelte:head>
	<meta name="theme-color" content="#FFF5F7" />
	<meta
		name="description"
		content="Togetherly — Közös tér a randik tervezéséhez és az emlékek megőrzéséhez."
	/>
	<meta property="og:title" content="Togetherly" />
	<meta
		property="og:description"
		content="Tervezzétek meg a randikat és őrizzétek meg az emlékeket együtt."
	/>
	<meta property="og:image" content={logo} />
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="hu_HU" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="Togetherly" />
	<meta
		name="twitter:description"
		content="Tervezzétek meg a randikat és őrizzétek meg az emlékeket együtt."
	/>
	<meta name="twitter:image" content={logo} />
</svelte:head>

<a href="#main-content" class="skip-link">Ugrás a tartalomhoz</a>

<main id="main-content">
	{@render children()}
</main>

<ToastContainer />

<style>
	.skip-link {
		position: absolute;
		top: -100%;
		left: 1rem;
		z-index: 10000;
		padding: 0.75rem 1.5rem;
		background: #333;
		color: #fff;
		border-radius: 0 0 0.5rem 0.5rem;
		text-decoration: none;
		font-size: 0.9rem;
		transition: top 0.2s;
	}

	.skip-link:focus {
		top: 0;
	}
</style>
