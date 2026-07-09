<script lang="ts">
	import { page } from '$app/state';
	import { House, AlertTriangle } from 'lucide-svelte';
	import AnimatedBackground from '$lib/components/animations/AnimatedBackground.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';

	const status = $derived(page.status ?? 500);
	const message = $derived(
		page.error?.message ?? 'Valami nem stimmel. Próbáld újra kicsit később.'
	);
</script>

<svelte:head>
	<title>Hiba — Randitervező 2000</title>
</svelte:head>

<div class="relative overflow-hidden">
	<AnimatedBackground variant="subtle" />
</div>

<main
	class="relative flex flex-1 flex-col items-center justify-center px-6 pt-24 pb-16 text-center"
>
	<span
		class="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blush-100 text-blush-600"
	>
		<AlertTriangle class="h-8 w-8" aria-hidden="true" />
	</span>

	<p class="mb-2 text-sm font-semibold tracking-wide text-blush-500 uppercase">
		{status} hiba
	</p>

	<h1 class="mb-4 font-serif text-3xl text-ink-900 sm:text-4xl">
		{status === 404 ? 'Ez az oldal nem található' : 'Valami elromlott'}
	</h1>

	<p class="mb-8 max-w-md text-ink-600">{message}</p>

	<AnimatedButton href="/" icon={House} iconPosition="left" size="lg">
		Vissza a főoldalra
	</AnimatedButton>
</main>

<Footer />
