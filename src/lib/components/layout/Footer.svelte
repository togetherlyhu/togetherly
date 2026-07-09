<script lang="ts">
	import { Heart } from 'lucide-svelte';

	const year = new Date().getFullYear();
</script>

<footer class="relative px-6 py-10 text-center">
	<p class="inline-flex items-center justify-center gap-1.5 text-sm text-ink-400">
		Készítette Matyi
		<Heart class="h-3.5 w-3.5 fill-current text-blush-400" aria-hidden="true" />
		Nikinek, {year}.
	</p>
</footer>
