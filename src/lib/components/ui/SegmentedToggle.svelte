<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { cn } from '$lib/utils/cn';

	export interface SegmentOption {
		value: string;
		label: string;
		icon?: ComponentType;
	}

	interface Props {
		options: SegmentOption[];
		value: string;
		onselect: (value: string) => void;
	}

	let { options, value, onselect }: Props = $props();

	const selectedIndex = $derived(options.findIndex((option) => option.value === value));
</script>

<div
	class="relative grid rounded-2xl border border-blush-200 bg-[var(--surface)] p-1.5 shadow-soft"
	style:grid-template-columns="repeat({options.length}, minmax(0, 1fr))"
>
	{#if selectedIndex >= 0}
		<div
			class="absolute top-1.5 bottom-1.5 left-1.5 rounded-xl bg-gradient-to-b from-blush-500 to-blush-600 shadow-glow transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
			style:width="calc((100% - 0.75rem) / {options.length})"
			style:transform="translateX({selectedIndex * 100}%)"
		></div>
	{/if}
	{#each options as option (option.value)}
		<button
			type="button"
			onclick={() => onselect(option.value)}
			class={cn(
				'relative z-10 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-colors duration-200',
				value === option.value ? 'text-white' : 'text-ink-600 hover:text-ink-900'
			)}
		>
			{#if option.icon}
				<option.icon class="h-4 w-4" aria-hidden="true" />
			{/if}
			{option.label}
		</button>
	{/each}
</div>
