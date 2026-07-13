<script lang="ts">
	import { enhance } from '$app/forms';
	import { Heart } from 'lucide-svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { popIn } from '$lib/motion/transitions';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let code = $state('');
	let loading = $state(false);
	let resending = $state(false);
</script>

<svelte:head>
	<title>Bejelentkezés — Togetherly</title>
</svelte:head>

<div class="flex min-h-[100svh] items-center justify-center px-4" in:popIn={{ duration: 600 }}>
	<div class="w-full max-w-sm space-y-6 text-center">
		<div class="space-y-2">
			<span
				class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
			>
				<Heart class="h-8 w-8" strokeWidth={2} />
			</span>
			<h1 class="font-serif text-3xl text-ink-900">
				{data.coupleCreated ? 'Közös tér létrehozva!' : 'Írd be a kódot'}
			</h1>
			<p class="text-ink-600">
				{#if data.coupleCreated}
					A partnered meghívót kapott. Most erősítsd meg a saját email címed.
				{:else}
					Küldtünk egy 6 számjegyű kódot az email címedre.
				{/if}
			</p>
		</div>

		<AnimatedCard padding="lg">
			<form
				method="POST"
				action="?/verify"
				use:enhance={() => {
					loading = true;
					return async ({ update }) => {
						loading = false;
						await update();
					};
				}}
				class="space-y-4"
			>
				<input type="hidden" name="participantId" value={data.participantId} />

				<input
					type="text"
					name="code"
					inputmode="numeric"
					maxlength="6"
					placeholder="123456"
					bind:value={code}
					required
					class="w-full rounded-2xl border-2 border-blush-200 bg-white px-5 py-4 text-center font-serif text-3xl tracking-[0.3em] text-ink-900 outline-none transition-colors placeholder:text-ink-400 placeholder:tracking-normal focus:border-blush-500"
				/>

				{#if form?.error && form?.step === 'verify'}
					<p class="text-sm text-blush-600">{form.error}</p>
				{/if}

				{#if form?.success && form?.step === 'resend'}
					<p class="text-sm text-green-600">Új kód elküldve!</p>
				{/if}

				<AnimatedButton
					type="submit"
					variant="primary"
					size="lg"
					fullWidth
					{loading}
					disabled={code.length < 6}
				>
					Bejelentkezés
				</AnimatedButton>
			</form>

			<form
				method="POST"
				action="?/resend"
				use:enhance={() => {
					resending = true;
					return async ({ update }) => {
						resending = false;
						await update();
					};
				}}
				class="mt-3"
			>
				<input type="hidden" name="participantId" value={data.participantId} />

				{#if form?.error && form?.step === 'resend'}
					<p class="mb-2 text-sm text-blush-600">{form.error}</p>
				{/if}

				<AnimatedButton type="submit" variant="secondary" fullWidth loading={resending}>
					Kód újraküldése
				</AnimatedButton>
			</form>
		</AnimatedCard>
	</div>
</div>
