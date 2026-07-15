<script lang="ts">
	import { enhance } from '$app/forms';
	import { Heart } from 'lucide-svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { popIn } from '$lib/motion/transitions';
	import { toastStore } from '$lib/stores/toast.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
	let loading = $state(false);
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
			<h1 class="font-serif text-3xl text-ink-900">Togetherly</h1>
			<p class="text-ink-600">Add meg az email címedet a bejelentkezéshez.</p>
		</div>

		<AnimatedCard padding="lg">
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
					class="w-full rounded-2xl border-2 border-blush-200 bg-white px-5 py-4 text-center font-serif text-2xl text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-blush-500"
				/>

				<AnimatedButton type="submit" variant="primary" size="lg" fullWidth {loading}>
					Küldjétek a kódot
				</AnimatedButton>
			</form>
		</AnimatedCard>

		<p class="text-xs text-ink-400">
			Még nincs helyed? A kód megadása után létrehozhatod a saját teredet.
		</p>
	</div>
</div>
