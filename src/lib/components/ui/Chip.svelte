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
			? 'border-status-planned bg-gradient-to-b from-status-planned-muted to-status-idea-muted text-status-planned shadow-glow'
			: 'border-border-subtle bg-surface-1 text-text-primary hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card'
	)}
>
	{#if Icon}
		<Icon
			class={cn('h-5 w-5 shrink-0', selected ? 'text-status-planned' : 'text-text-muted')}
			aria-hidden="true"
		/>
	{/if}
	<span class="flex-1 text-sm sm:text-base">{label}</span>
	{#if selected}
		<Check class="h-4 w-4 shrink-0 text-status-planned" aria-hidden="true" />
	{/if}
</button>
