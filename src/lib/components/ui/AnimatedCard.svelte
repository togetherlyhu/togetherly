<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils/cn';

	type Padding = 'sm' | 'md' | 'lg';

	interface Props {
		hoverLift?: boolean;
		padding?: Padding;
		glass?: boolean;
		interactive?: boolean;
		class?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	}

	let {
		hoverLift = false,
		padding = 'md',
		glass = false,
		interactive = false,
		class: className,
		onclick,
		children
	}: Props = $props();

	const paddingClasses: Record<Padding, string> = {
		sm: 'p-4',
		md: 'p-6',
		lg: 'p-8'
	};

	const sharedClass = $derived(
		cn(
			'block rounded-2xl border border-blush-200 text-left shadow-card',
			'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
			glass ? 'bg-[var(--surface)]/70 backdrop-blur-lg' : 'bg-[var(--surface)]',
			hoverLift &&
				'hover:-translate-y-1.5 hover:shadow-glow hover:border-blush-200 hover:bg-[var(--surface)]',
			(interactive || onclick) && 'w-full cursor-pointer active:scale-[0.99]',
			paddingClasses[padding],
			className
		)
	);
</script>

{#if interactive || onclick}
	<button type="button" {onclick} class={sharedClass}>
		{@render children()}
	</button>
{:else}
	<div class={sharedClass}>
		{@render children()}
	</div>
{/if}
