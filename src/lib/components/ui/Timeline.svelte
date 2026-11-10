<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils/cn';

	interface Item {
		id: string;
		date: string;
		title: string;
		description?: string;
		icon?: any;
		variant?: 'date' | 'memory' | 'milestone';
	}

	interface Props {
		items: Item[];
		class?: string;
	}

	let { items, class: className }: Props = $props();

	const variantColors: Record<string, string> = {
		date: 'bg-status-planned-muted text-status-planned',
		memory: 'bg-status-completed-muted text-status-completed',
		milestone: 'bg-status-idea-muted text-status-idea'
	};
</script>

<ol class={cn('relative space-y-4 border-l-2 border-border-subtle pl-6', className)}>
	{#each items as item (item.id)}
		<li class="relative">
			<span
				class={cn(
					'absolute -left-[1.4rem] top-1 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-surface-0',
					variantColors[item.variant ?? 'date']
				)}
			>
				{#if item.icon}
					<item.icon class="h-3.5 w-3.5" />
				{:else}
					<span class="h-2 w-2 rounded-full bg-current"></span>
				{/if}
			</span>
			<div class="rounded-xl border border-border-subtle bg-surface-1 p-4 shadow-card">
				<p class="text-xs font-medium uppercase tracking-wide text-text-muted">{item.date}</p>
				<h4 class="mt-1 font-serif text-lg text-text-primary">{item.title}</h4>
				{#if item.description}
					<p class="mt-1 text-sm text-text-secondary">{item.description}</p>
				{/if}
			</div>
		</li>
	{/each}
</ol>
