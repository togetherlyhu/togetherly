<script lang="ts">
	import '../app.css';
	import logo from '$lib/assets/logo.png';
	import { onMount } from 'svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';
	import { initErrorCapture } from '$lib/client/errorCapture';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import { beforeNavigate, afterNavigate } from '$app/navigation';
	import { christmas } from '$lib/stores/christmas.svelte';
	import ChristmasEffects from '$lib/components/christmas/ChristmasEffects.svelte';

	let { children } = $props();
	let isNavigating = $state(false);
	let navTimer: ReturnType<typeof setTimeout> | undefined;

	beforeNavigate(() => {
		isNavigating = true;
		if (navTimer) clearTimeout(navTimer);
		navTimer = setTimeout(() => {
			isNavigating = false;
		}, 1200);
	});
	afterNavigate(() => {
		if (navTimer) clearTimeout(navTimer);
		isNavigating = false;
	});

	$effect(() => {
		motionPreference.init();
		theme.init();
		christmas.init();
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

{#if isNavigating}
	<div class="nav-loading-bar" aria-hidden="true"></div>
{/if}

<ChristmasEffects />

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

	.nav-loading-bar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		height: 3px;
		z-index: 10000;
		background: linear-gradient(90deg, #e8749e, #b76e79);
		transform-origin: left;
		animation: nav-loading 1.2s ease-in-out infinite;
	}

	@keyframes nav-loading {
		0% {
			transform: scaleX(0);
		}
		50% {
			transform: scaleX(0.7);
		}
		100% {
			transform: scaleX(1);
		}
	}
</style>
