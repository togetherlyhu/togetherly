<script lang="ts">
	import { Heart } from 'lucide-svelte';
	import AnimatedButton from './AnimatedButton.svelte';
	import { popIn } from '$lib/motion/transitions';

	interface Props {
		onverified: () => void;
	}

	let { onverified }: Props = $props();

	let year = $state('');
	let error = $state('');
	let loading = $state(false);

	async function handleSubmit() {
		error = '';
		loading = true;

		try {
			const res = await fetch('/api/verify', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ year: year.trim() })
			});

			const data = await res.json();

			if (data.ok) {
				onverified();
			} else {
				error = data.error ?? 'Valami nem stimmel, próbáld újra, kicsim!';
			}
		} catch {
			error = 'Hálózati hiba. Próbáld újra később, drágám.';
		} finally {
			loading = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') handleSubmit();
	}
</script>

<div class="flex min-h-[100svh] items-center justify-center px-4" in:popIn={{ duration: 600 }}>
	<div class="w-full max-w-sm space-y-6 text-center">
		<div class="space-y-2">
			<span
				class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
			>
				<Heart class="h-8 w-8" strokeWidth={2} />
			</span>
			<h1 class="font-serif text-3xl text-ink-900">Csak egy gyors kérdés, drágám ♥</h1>
			<p class="text-ink-600">Hogy biztosan te légy az, írd be a születési éved, kicsim!</p>
		</div>

		<div class="space-y-4">
			<input
				type="text"
				inputmode="numeric"
				maxlength="4"
				placeholder="Évszám (pl. 1995)"
				bind:value={year}
				onkeydown={handleKeydown}
				disabled={loading}
				class="w-full rounded-2xl border-2 border-blush-200 bg-white px-5 py-4 text-center font-serif text-2xl text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-blush-500 disabled:opacity-50"
			/>

			{#if error}
				<p class="text-sm text-blush-600">{error}</p>
			{/if}

			<AnimatedButton
				variant="primary"
				size="lg"
				fullWidth
				{loading}
				disabled={year.trim().length < 4}
				onclick={handleSubmit}
			>
				Gyerünk tovább ♥
			</AnimatedButton>
		</div>
	</div>
</div>
