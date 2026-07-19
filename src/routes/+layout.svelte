<script lang="ts">
	import '../app.css';
	import logo from '$lib/assets/logo.png';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';
	import { initErrorCapture } from '$lib/client/errorCapture';

	let { children } = $props();

	$effect(() => {
		motionPreference.init();
		theme.init();
	});

	onMount(() => {
		initErrorCapture();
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

{#if navigating.to}
	<div class="loading-overlay" aria-live="polite" aria-label="Oldal betöltése">
		<div class="loading-content">
			<div class="pump">
				<img src={logo} alt="" class="h-10 w-10 rounded-lg object-contain" />
			</div>
		</div>
	</div>
{/if}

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

	.loading-overlay {
		position: fixed;
		inset: 0;
		z-index: 9999;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--surface);
		opacity: 0.9;
		backdrop-filter: blur(4px);
	}

	.loading-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
	}

	.pump {
		animation: pump 1s ease-in-out infinite;
		transform-origin: center;
	}

	@keyframes pump {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.35);
		}
	}
</style>
