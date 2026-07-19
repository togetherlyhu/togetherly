<script lang="ts">
	import Logo from '$lib/components/ui/Logo.svelte';

	const year = new Date().getFullYear();
</script>

<footer class="relative px-6 py-10 text-center">
	<nav class="mb-3 flex items-center justify-center gap-4 text-sm text-ink-400">
		<a href="/terms" class="footer-link">Felhasználási feltételek</a>
		<span class="text-ink-400/40">·</span>
		<a href="/privacy" class="footer-link">Adatvédelem</a>
	</nav>
	<p class="inline-flex items-center justify-center gap-1.5 text-sm text-ink-400">
		<Logo size="sm" />
		{year}
	</p>
</footer>

<style>
	.footer-link {
		color: inherit;
		text-decoration: none;
		transition: color 0.2s;
	}

	.footer-link:hover {
		color: var(--accent);
	}
</style>
