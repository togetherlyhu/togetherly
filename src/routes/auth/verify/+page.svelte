<script lang="ts">
	import { enhance } from '$app/forms';
	import Logo from '$lib/components/ui/Logo.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import Confetti from '$lib/components/animations/Confetti.svelte';
	import { popIn } from '$lib/motion/transitions';
	import { consumeToast } from '$lib/utils/toast';
	import { toastStore } from '$lib/stores/toast.svelte';
	import type { PageData } from './$types';
	import { onMount, onDestroy } from 'svelte';

	let { data }: { data: PageData } = $props();
	let code = $state('');
	let loading = $state(false);
	let confettiTrigger = $state(0);
	let resending = $state(false);
	let cooldown = $state(0);
	let inputEl: HTMLInputElement | undefined = $state();
	let timer: ReturnType<typeof setInterval> | undefined;

	function startCooldown() {
		cooldown = 30;
		timer = setInterval(() => {
			cooldown--;
			if (cooldown <= 0) {
				clearInterval(timer);
				timer = undefined;
			}
		}, 1000);
	}

	function handleKeydown(e: KeyboardEvent) {
		const allowed = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];
		if (allowed.includes(e.key) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v')) return;
		if (!/^\d$/.test(e.key)) e.preventDefault();
	}

	function handleInput(e: Event) {
		const val = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 6);
		code = val;
		if (val.length === 6) {
			inputEl?.closest('form')?.requestSubmit();
		}
	}

	function handlePaste(e: ClipboardEvent) {
		e.preventDefault();
		const text = e.clipboardData?.getData('text') ?? '';
		const val = text.replace(/\D/g, '').slice(0, 6);
		code = val;
		if (inputEl) inputEl.value = val;
		if (val.length === 6) {
			inputEl?.closest('form')?.requestSubmit();
		}
	}

	onMount(() => {
		consumeToast();
		inputEl?.focus();
		if (data.coupleCreated) confettiTrigger = 1;
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});
</script>

<svelte:head>
	<title>Bejelentkezés — Togetherly</title>
</svelte:head>

<Confetti trigger={confettiTrigger} />
<div class="flex min-h-[100svh] items-center justify-center px-4" in:popIn={{ duration: 600 }}>
	<div class="w-full max-w-sm space-y-6 text-center">
		<div class="space-y-2">
			<div class="mx-auto">
				<Logo size="lg" />
			</div>
			<h1 class="font-serif text-3xl text-text-primary">
				{data.coupleCreated ? 'Közös tér létrehozva!' : 'Írd be a kódot'}
			</h1>
			<p class="text-text-secondary">
				{#if data.coupleCreated}
					A partnered meghívót kapott. Most erősítsd meg a saját email címed.
				{:else}
					Küldtünk egy 6 számjegyű kódot az email címedre.
				{/if}
			</p>
			<p class="text-xs text-text-muted">
				Nem találod? Nézd meg a spam mappádat, vagy kérj új kódot.
			</p>
		</div>

		<AnimatedCard padding="lg">
			{#if data.maintenanceMode}
				<div class="space-y-4">
					<p class="text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">
						Az oldal karbantartás alatt áll. Csak a rendszergazdák tudnak bejelentkezni.
					</p>
					<form
						method="POST"
						action="?/verify"
						use:enhance={() => {
							loading = true;
							return async ({ result, update }) => {
								loading = false;
								if (result.type === 'failure') {
									const data = result.data as Record<string, unknown>;
									const step = data?.step;
									const msg = data?.error;
									if (step === 'verify' && typeof msg === 'string') {
										toastStore.push(msg, { variant: 'error' });
									}
								}
								await update();
							};
						}}
						class="space-y-4"
					>
						{#if data.participantId}
							<input type="hidden" name="participantId" value={data.participantId} />
						{/if}
						{#if data.email}
							<input type="hidden" name="email" value={data.email} />
						{/if}

						<input
							bind:this={inputEl}
							type="text"
							name="code"
							inputmode="numeric"
							pattern="[0-9]*"
							maxlength="6"
							placeholder="123456"
							value={code}
							onkeydown={handleKeydown}
							oninput={handleInput}
							onpaste={handlePaste}
							required
							class="w-full rounded-2xl border-2 border-blush-200 bg-surface px-5 py-4 text-center font-serif text-3xl tracking-[0.3em] text-text-primary outline-none transition-colors placeholder:text-text-muted placeholder:tracking-normal focus:border-blush-500"
						/>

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
				</div>
			{:else}
				<form
					method="POST"
					action="?/verify"
					use:enhance={() => {
						loading = true;
						return async ({ result, update }) => {
							loading = false;
							if (result.type === 'failure') {
								const data = result.data as Record<string, unknown>;
								const step = data?.step;
								const msg = data?.error;
								if (step === 'verify' && typeof msg === 'string') {
									toastStore.push(msg, { variant: 'error' });
								}
							}
							await update();
						};
					}}
					class="space-y-4"
				>
					{#if data.participantId}
						<input type="hidden" name="participantId" value={data.participantId} />
					{/if}
					{#if data.email}
						<input type="hidden" name="email" value={data.email} />
					{/if}

					<input
						bind:this={inputEl}
						type="text"
						name="code"
						inputmode="numeric"
						pattern="[0-9]*"
						maxlength="6"
						placeholder="123456"
						value={code}
						onkeydown={handleKeydown}
						oninput={handleInput}
						required
						class="w-full rounded-2xl border-2 border-blush-200 bg-surface px-5 py-4 text-center font-serif text-3xl tracking-[0.3em] text-text-primary outline-none transition-colors placeholder:text-text-muted placeholder:tracking-normal focus:border-blush-500"
					/>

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
						return async ({ result, update }) => {
							resending = false;
							if (result.type === 'success') {
								toastStore.push('Új kód elküldve!', { variant: 'success' });
								startCooldown();
							} else if (result.type === 'failure') {
								const msg = (result.data as Record<string, unknown>)?.error;
								if (typeof msg === 'string') toastStore.push(msg, { variant: 'error' });
							}
							await update();
						};
					}}
					class="mt-3"
				>
					{#if data.participantId}
						<input type="hidden" name="participantId" value={data.participantId} />
					{/if}
					{#if data.email}
						<input type="hidden" name="email" value={data.email} />
					{/if}

					<AnimatedButton
						type="submit"
						variant="secondary"
						fullWidth
						loading={resending}
						disabled={cooldown > 0}
					>
						{cooldown > 0 ? `Újraküldés ${cooldown}s múlva` : 'Kód újraküldése'}
					</AnimatedButton>
				</form>
			{/if}
		</AnimatedCard>
	</div>
</div>
