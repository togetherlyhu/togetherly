<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils/cn';

	type Padding = 'sm' | 'md' | 'lg';
	type Variant = 'default' | 'glass' | 'elevated' | 'subtle';

	interface Props {
		hoverLift?: boolean;
		padding?: Padding;
		glass?: boolean;
		variant?: Variant;
		interactive?: boolean;
		class?: string;
		onclick?: (event: MouseEvent) => void;
		children: Snippet;
	}

	let {
		hoverLift = false,
		padding = 'md',
		glass = false,
		variant = 'default',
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

	const variantClasses: Record<Variant, string> = {
		default: 'bg-surface-1 border-border-subtle shadow-card',
		glass: 'bg-surface-1/70 backdrop-blur-lg border-border-subtle shadow-card',
		elevated: 'bg-surface-2 border-border-subtle shadow-soft',
		subtle: 'bg-surface-0 border-border-subtle shadow-none'
	};

	const sharedClass = $derived(
		cn(
			'block rounded-2xl border text-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
			variantClasses[glass ? 'glass' : variant],
			hoverLift &&
				'hover:-translate-y-1.5 hover:shadow-glow hover:border-border-strong hover:bg-surface-1',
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
