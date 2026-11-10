<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		title?: string;
		description?: string;
		class?: string;
		children: Snippet;
	}

	let { title, description, class: className, children }: Props = $props();
</script>

<section class={cn('mb-8', className)}>
	{#if title}
		<div class="mb-4">
			<h2 class="font-serif text-xl text-text-primary sm:text-2xl">{title}</h2>
			{#if description}
				<p class="mt-1 text-sm text-text-secondary">{description}</p>
			{/if}
		</div>
	{/if}
	{@render children()}
</section>
