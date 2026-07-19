<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { Check } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		label: string;
		selected?: boolean;
		icon?: ComponentType;
		disabled?: boolean;
		onclick?: () => void;
	}

	let { label, selected = false, icon: Icon, disabled = false, onclick }: Props = $props();
</script>

<button
	type="button"
	{disabled}
	aria-pressed={selected}
	{onclick}
	class={cn(
		'group relative flex items-center gap-2.5 rounded-2xl border-2 px-4 py-3.5 text-left font-medium transition-[transform,box-shadow,border-color,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
		'active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
		selected
			? 'border-blush-500 bg-gradient-to-b from-blush-100 to-blush-50 text-blush-700 shadow-glow'
			: 'border-blush-100 bg-[var(--surface)] text-ink-900 hover:-translate-y-0.5 hover:border-blush-300 hover:shadow-card'
	)}
>
	{#if Icon}
		<Icon
			class={cn('h-5 w-5 shrink-0', selected ? 'text-blush-600' : 'text-ink-400')}
			aria-hidden="true"
		/>
	{/if}
	<span class="flex-1 text-sm sm:text-base">{label}</span>
	{#if selected}
		<Check class="h-4 w-4 shrink-0 text-blush-600" aria-hidden="true" />
	{/if}
</button>
