<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.png';
	import { onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';
	import { Heart } from 'lucide-svelte';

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

<svelte:head>
	<link rel="icon" href={favicon} />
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
	<meta property="og:type" content="website" />
	<meta property="og:locale" content="hu_HU" />
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<a href="#main-content" class="skip-link">Ugrás a tartalomhoz</a>

{#if navigating.to}
	<div class="nav-loading" aria-live="polite" aria-label="Oldal betöltése">
		<Heart class="h-5 w-5 text-blush-400 animate-pulse" />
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

	.nav-loading {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		height: 3px;
		z-index: 9999;
		display: flex;
		align-items: center;
		justify-content: center;
		background: linear-gradient(90deg, transparent, rgba(232, 135, 158, 0.3), transparent);
		animation: slideAcross 1s ease-in-out infinite;
	}

	@keyframes slideAcross {
		0% {
			transform: translateX(-100%);
		}
		100% {
			transform: translateX(100%);
		}
	}
</style>
