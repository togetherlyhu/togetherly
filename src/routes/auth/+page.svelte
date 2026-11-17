<script lang="ts">
	import { enhance } from '$app/forms';
	import Logo from '$lib/components/ui/Logo.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { popIn } from '$lib/motion/transitions';
	import { fly } from 'svelte/transition';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { onMount } from 'svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let loading = $state(false);

	onMount(() => {
		consumeToast();
	});
</script>

<svelte:head>
	<title>Bejelentkezés — Togetherly</title>
</svelte:head>

<div class="flex min-h-[100svh] items-center justify-center px-4" in:popIn={{ duration: 600 }}>
	<div class="w-full max-w-sm space-y-6 text-center">
		<div class="flex justify-start" in:fly={{ x: -12, duration: 400, delay: 100 }}>
			<a
				href="/"
				class="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-1/80 px-3 py-2 text-sm text-text-secondary backdrop-blur-xl transition-colors hover:text-text-primary"
				aria-label="Vissza a főoldalra"
			>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="h-4 w-4"
				>
					<path d="m12 19-7-7 7-7" /><path d="M19 12H5" />
				</svg>
				Vissza
			</a>
		</div>
		<div class="space-y-2">
			<div class="mx-auto">
				<Logo size="lg" />
			</div>
			<h1 class="font-serif text-3xl text-text-primary">Togetherly</h1>
			<p class="text-text-secondary">Add meg az email címedet a bejelentkezéshez.</p>
		</div>

		{#if data.registrationPaused}
			<p class="text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
				Az új regisztrációk jelenleg szünetelnek. Csak a meglévő felhasználók tudnak bejelentkezni.
			</p>
		{/if}

		<AnimatedCard padding="lg">
			{#if data.maintenanceMode}
				<div class="space-y-4">
					<p class="text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
						Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.
					</p>
					<form
						method="POST"
						use:enhance={() => {
							loading = true;
							return async ({ result, update }) => {
								loading = false;
								if (result.type === 'failure') {
									const msg = (result.data as Record<string, unknown>)?.error;
									if (typeof msg === 'string') toastStore.push(msg, { variant: 'error' });
								}
								await update();
							};
						}}
						class="space-y-4"
					>
						<input
							type="email"
							name="email"
							required
							placeholder="pelda@email.com"
							class="w-full rounded-2xl border-2 border-blush-200 bg-surface px-5 py-4 text-center font-serif text-2xl text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-blush-500"
						/>

						<AnimatedButton type="submit" variant="primary" size="lg" fullWidth {loading}>
							Bejelentkezés
						</AnimatedButton>
					</form>
				</div>
			{:else}
				<form
					method="POST"
					use:enhance={() => {
						loading = true;
						return async ({ result, update }) => {
							loading = false;
							if (result.type === 'failure') {
								const msg = (result.data as Record<string, unknown>)?.error;
								if (typeof msg === 'string') toastStore.push(msg, { variant: 'error' });
							}
							await update();
						};
					}}
					class="space-y-4"
				>
					<input
						type="email"
						name="email"
						required
						placeholder="pelda@email.com"
						class="w-full rounded-2xl border-2 border-blush-200 bg-surface px-5 py-4 text-center font-serif text-2xl text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-blush-500"
					/>

					<AnimatedButton type="submit" variant="primary" size="lg" fullWidth {loading}>
						Küldjétek a kódot
					</AnimatedButton>
				</form>
			{/if}
		</AnimatedCard>

		<p class="text-xs text-text-muted">
			Még nincs helyed? A kód megadása után létrehozhatod a saját teredet.
		</p>
	</div>
</div>
