<script lang="ts">
	import Logo from '$lib/components/ui/Logo.svelte';
</script>

<svelte:head>
	<title>Karbantartás — Togetherly</title>
</svelte:head>

<div class="flex min-h-[80svh] flex-col items-center justify-center px-4 text-center">
	<div class="max-w-md space-y-4">
		<div class="mx-auto">
			<Logo size="lg" />
		</div>
		<h1 class="font-serif text-3xl text-ink-900">Karbantartás</h1>
		<p class="text-ink-600">Jelenleg karbantartást végzünk az oldalon. Hamarosan visszatérünk!</p>
		<p class="text-sm text-ink-400">Kérjük, próbáld meg később újra.</p>
	</div>
	<a
		href="/auth"
		class="mt-12 text-xs text-ink-400 opacity-40 transition-opacity hover:opacity-70"
	>
		admin
	</a>
</div>
