<script lang="ts">
	import { ChevronRight } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface Crumb {
		label: string;
		href?: string;
	}

	interface Props {
		items: Crumb[];
		class?: string;
	}

	let { items, class: className }: Props = $props();
</script>

<nav
	aria-label="Breadcrumb"
	class={cn('mb-4 flex flex-wrap items-center gap-1 text-sm text-text-secondary', className)}
>
	{#each items as item, i (i)}
		{#if i > 0}
			<ChevronRight class="h-3.5 w-3.5 text-text-disabled" />
		{/if}
		{#if item.href}
			<a href={item.href} class="transition-colors hover:text-text-primary">{item.label}</a>
		{:else}
			<span class="text-text-primary">{item.label}</span>
		{/if}
	{/each}
</nav>
