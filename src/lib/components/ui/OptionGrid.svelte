<script lang="ts">
	import type { ComponentType } from 'svelte';
	import Chip from './Chip.svelte';

	export interface GridOption {
		value: string;
		label: string;
		icon?: ComponentType;
	}

	interface Props {
		options: GridOption[];
		value: string;
		columns?: 2 | 3;
		onselect?: (value: string) => void;
	}

	let { options, value = $bindable(), columns = 2, onselect }: Props = $props();

	function select(optionValue: string) {
		value = optionValue;
		onselect?.(optionValue);
	}
</script>

<div class="grid gap-3" class:grid-cols-2={columns === 2} class:sm:grid-cols-3={columns === 3}>
	{#each options as option (option.value)}
		<Chip
			label={option.label}
			icon={option.icon}
			selected={value === option.value}
			onclick={() => select(option.value)}
		/>
	{/each}
</div>
