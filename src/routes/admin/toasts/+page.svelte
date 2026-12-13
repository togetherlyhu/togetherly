<script lang="ts">
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import { toastStore, type ToastVariant } from '$lib/stores/toast.svelte';

	const examples: { variant: ToastVariant; label: string; message: string }[] = [
		{
			variant: 'success',
			label: 'Siker',
			message: 'A művelet sikeresen befejeződött.'
		},
		{
			variant: 'error',
			label: 'Hiba',
			message: 'Nem sikerült elmenteni a beállításokat.'
		},
		{
			variant: 'warning',
			label: 'Figyelmeztetés',
			message: 'A művelet részben sikerült. Ellenőrizd az eredményt.'
		},
		{
			variant: 'info',
			label: 'Információ',
			message: 'A módosítások feldolgozása folyamatban van.'
		}
	];

	function showToast(variant: ToastVariant, message: string) {
		toastStore.push(message, { variant });
	}

	function showAllToasts() {
		for (const example of examples) showToast(example.variant, example.message);
	}
</script>

<svelte:head>
	<title>Toast tesztelése — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<h1 class="font-serif text-3xl text-text-primary">Toast tesztelése</h1>
			<p class="mt-2 text-sm text-text-secondary">
				Próbáld ki az értesítések összes változatát és ellenőrizd a megjelenésüket.
			</p>
		</div>
		<AnimatedButton variant="secondary" onclick={showAllToasts}>
			Mind a négy megjelenítése
		</AnimatedButton>
	</div>

	<div class="grid gap-4 sm:grid-cols-2">
		{#each examples as example (example.variant)}
			<AnimatedCard padding="lg">
				<div class="flex h-full flex-col items-start gap-4">
					<div>
						<h2 class="font-medium text-text-primary">{example.label}</h2>
						<p class="mt-1 text-sm text-text-muted">
							Változat: <code>{example.variant}</code>
						</p>
					</div>
					<p class="text-sm text-text-secondary">{example.message}</p>
					<AnimatedButton
						variant="secondary"
						size="sm"
						onclick={() => showToast(example.variant, example.message)}
					>
						Toast megjelenítése
					</AnimatedButton>
				</div>
			</AnimatedCard>
		{/each}
	</div>
</div>
