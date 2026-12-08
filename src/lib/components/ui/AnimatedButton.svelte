<script lang="ts">
	import type { Snippet, ComponentType } from 'svelte';
	import { cn } from '$lib/utils/cn';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';

	type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
	type Size = 'sm' | 'md' | 'lg';

	interface Props {
		variant?: Variant;
		size?: Size;
		type?: 'button' | 'submit' | 'reset';
		href?: string;
		target?: string;
		rel?: string;
		disabled?: boolean;
		loading?: boolean;
		fullWidth?: boolean;
		icon?: ComponentType;
		iconPosition?: 'left' | 'right';
		class?: string;
		onclick?: (event: MouseEvent) => void;
		'aria-haspopup'?: 'menu';
		'aria-expanded'?: boolean;
		'aria-controls'?: string;
		children: Snippet;
	}

	let {
		variant = 'primary',
		size = 'md',
		type = 'button',
		href,
		target,
		rel,
		disabled = false,
		loading = false,
		fullWidth = false,
		icon: Icon,
		iconPosition = 'left',
		class: className,
		'aria-haspopup': ariaHasPopup,
		'aria-expanded': ariaExpanded,
		'aria-controls': ariaControls,
		onclick,
		children
	}: Props = $props();

	const variantClasses: Record<Variant, string> = {
		primary:
			'bg-gradient-to-b from-blush-500 to-blush-600 text-white shadow-glow hover:brightness-105 active:brightness-95',
		secondary:
			'bg-[var(--surface)] text-ink-900 shadow-card hover:shadow-glow border border-blush-200',
		ghost: 'bg-transparent text-text-primary hover:bg-surface-2',
		outline: 'bg-transparent text-status-planned border-2 border-border-strong hover:bg-surface-2',
		danger:
			'bg-[var(--surface)] text-red-600 shadow-card hover:shadow-glow border border-red-200 hover:bg-red-50'
	};

	const sizeClasses: Record<Size, string> = {
		sm: 'h-10 px-4 text-sm gap-1.5',
		md: 'h-12 px-6 text-base gap-2',
		lg: 'h-14 px-8 text-lg gap-2.5'
	};

	let ripples = $state<{ id: string; x: number; y: number; size: number }[]>([]);

	function spawnRipple(event: PointerEvent) {
		if (disabled || loading || motionPreference.reduced) return;
		const target = event.currentTarget as HTMLElement;
		const rect = target.getBoundingClientRect();
		const size = Math.max(rect.width, rect.height) * 1.6;
		const id = crypto.randomUUID();
		ripples.push({
			id,
			x: event.clientX - rect.left - size / 2,
			y: event.clientY - rect.top - size / 2,
			size
		});
		setTimeout(() => {
			ripples = ripples.filter((r) => r.id !== id);
		}, 650);
	}

	function handleClick(event: MouseEvent) {
		if (disabled || loading) return;
		onclick?.(event);
	}

	const sharedClass = $derived(
		cn(
			'relative inline-flex select-none items-center justify-center overflow-hidden rounded-2xl font-medium',
			'transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
			'active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
			variantClasses[variant],
			sizeClasses[size],
			fullWidth && 'w-full',
			className
		)
	);
</script>

{#snippet content()}
	{#if loading}
		<span
			class="border-current/30 h-4 w-4 animate-spin rounded-full border-2 border-t-current"
			aria-hidden="true"
		></span>
	{:else if Icon && iconPosition === 'left'}
		<Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" />
	{/if}
	<span class="inline-flex items-center gap-1.5">{@render children()}</span>
	{#if Icon && iconPosition === 'right' && !loading}
		<Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" />
	{/if}
{/snippet}

{#if href && !disabled}
	<a {href} {target} {rel} class={sharedClass} onpointerdown={spawnRipple}>
		{@render content()}
		{#each ripples as ripple (ripple.id)}
			<span
				class="pointer-events-none absolute rounded-full bg-white/40"
				style:left="{ripple.x}px"
				style:top="{ripple.y}px"
				style:width="{ripple.size}px"
				style:height="{ripple.size}px"
				style="animation: ripple 650ms ease-out forwards"
			></span>
		{/each}
	</a>
{:else}
	<button
		{type}
		{disabled}
		class={sharedClass}
		aria-haspopup={ariaHasPopup}
		aria-expanded={ariaExpanded}
		aria-controls={ariaControls}
		onpointerdown={spawnRipple}
		onclick={handleClick}
		aria-busy={loading}
	>
		{@render content()}
		{#each ripples as ripple (ripple.id)}
			<span
				class="pointer-events-none absolute rounded-full bg-white/40"
				style:left="{ripple.x}px"
				style:top="{ripple.y}px"
				style:width="{ripple.size}px"
				style:height="{ripple.size}px"
				style="animation: ripple 650ms ease-out forwards"
			></span>
		{/each}
	</button>
{/if}

<style>
	@keyframes ripple {
		from {
			transform: scale(0);
			opacity: 0.55;
		}
		to {
			transform: scale(1);
			opacity: 0;
		}
	}
</style>
