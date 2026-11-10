<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ComponentType } from 'svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		icon?: ComponentType;
		title: string;
		description?: string;
		class?: string;
		children?: Snippet;
	}

	let { icon: Icon, title, description, class: className, children }: Props = $props();
</script>

<div
	class={cn(
		'flex flex-col items-center justify-center gap-3 rounded-2xl border border-border-subtle bg-surface-1 px-6 py-10 text-center',
		className
	)}
>
	{#if Icon}
		<span
			class="flex h-14 w-14 items-center justify-center rounded-2xl bg-status-planned-muted text-status-planned"
		>
			<Icon class="h-7 w-7" aria-hidden="true" />
		</span>
	{/if}
	<h3 class="font-serif text-xl text-text-primary">{title}</h3>
	{#if description}
		<p class="max-w-sm text-sm leading-relaxed text-text-secondary">{description}</p>
	{/if}
	{#if children}
		<div class="mt-2">
			{@render children()}
		</div>
	{/if}
</div>
