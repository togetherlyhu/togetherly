<script lang="ts">
	import { page } from '$app/state';
	import { House, AlertTriangle, ArrowLeft } from 'lucide-svelte';
	import AnimatedBackground from '$lib/components/animations/AnimatedBackground.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';

	const status = $derived(page.status ?? 500);

	const errorMessages: Record<number, { title: string; description: string }> = {
		404: {
			title: 'Ez az oldal nem található',
			description: 'Lehet, hogy rossz linket kaptál, vagy az oldalt már áthelyezték.'
		},
		403: {
			title: 'Nincs hozzáférésed',
			description: 'Ehhez az oldalhoz nincs jogosultságod.'
		},
		401: {
			title: 'Bejelentkezés szükséges',
			description: 'Kérjük, jelentkezz be a folytatáshoz.'
		},
		500: {
			title: 'Valami elromlott',
			description: 'Szerver hiba történt. Kérjük, próbáld újra kicsit később.'
		}
	};

	const errorInfo = $derived(errorMessages[status] ?? errorMessages[500]);
</script>

<svelte:head>
	<title>{status} hiba — Togetherly</title>
</svelte:head>

<div class="relative flex min-h-svh flex-col overflow-hidden bg-surface-0">
	<AnimatedBackground variant="subtle" />

	<main
		class="relative flex min-h-svh flex-1 flex-col items-center justify-center px-6 pt-24 pb-16 text-center"
		role="alert"
		aria-live="assertive"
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
		{errorInfo.title}
	</h1>

	<p class="mb-8 max-w-md text-ink-600">
		{errorInfo.description}
	</p>

	{#if status === 401 || status === 403}
		<div class="flex flex-col gap-3 sm:flex-row">
			<AnimatedButton href="/auth" icon={House} iconPosition="left" size="lg">
				Bejelentkezés
			</AnimatedButton>
			<AnimatedButton href="/" variant="secondary" icon={ArrowLeft} iconPosition="left" size="lg">
				Főoldal
			</AnimatedButton>
		</div>
	{:else}
		<div class="flex flex-col gap-3 sm:flex-row">
			<AnimatedButton href="/" icon={House} iconPosition="left" size="lg">
				Vissza a főoldalra
			</AnimatedButton>
			<AnimatedButton href="javascript:location.reload()" variant="secondary" size="lg">
				Újratöltés
			</AnimatedButton>
		</div>
	{/if}
	</main>

	<Footer />
</div>
