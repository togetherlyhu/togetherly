<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { cn } from '$lib/utils/cn';

	type Variant = 'solid' | 'ghost' | 'outline';
	type Size = 'sm' | 'md' | 'lg';

	interface Props {
		icon: ComponentType;
		label: string;
		variant?: Variant;
		size?: Size;
		class?: string;
		onclick?: (event: MouseEvent) => void;
	}

	let {
		icon: Icon,
		label,
		variant = 'ghost',
		size = 'md',
		class: className,
		onclick
	}: Props = $props();

	const variantClasses: Record<Variant, string> = {
		solid: 'bg-blush-500 text-white shadow-soft hover:brightness-105',
		ghost: 'bg-[var(--surface)]/70 text-ink-900 hover:bg-[var(--surface)] shadow-soft',
		outline: 'bg-transparent text-text-primary border border-border-subtle hover:bg-surface-2'
	};

	const sizeClasses: Record<Size, string> = {
		sm: 'h-9 w-9',
		md: 'h-11 w-11',
		lg: 'h-13 w-13'
	};

	const iconSize: Record<Size, number> = { sm: 16, md: 18, lg: 22 };
</script>

<button
	type="button"
	aria-label={label}
	title={label}
	{onclick}
	class={cn(
		'inline-flex items-center justify-center rounded-full transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-90',
		variantClasses[variant],
		sizeClasses[size],
		className
	)}
>
	<Icon size={iconSize[size]} aria-hidden="true" />
</button>
