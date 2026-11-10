<script lang="ts">
	import { untrack } from 'svelte';
	import { Clock } from 'lucide-svelte';
	import OptionGrid from '$lib/components/ui/OptionGrid.svelte';
	import { TIME_SLOT_OPTIONS } from '$lib/data/questions';
	import type { TimeSlot } from '$lib/types/datePlan';

	interface Props {
		timeSlot: TimeSlot | undefined;
		exact: string | null;
		onSlotChange: (slot: TimeSlot) => void;
		onExactChange: (exact: string | null) => void;
	}

	let { timeSlot, exact, onSlotChange, onExactChange }: Props = $props();

	let showExact = $state(untrack(() => !!exact));

	function toggleExact() {
		showExact = !showExact;
		if (!showExact) onExactChange(null);
	}
</script>

<div class="space-y-5">
	<OptionGrid
		options={TIME_SLOT_OPTIONS}
		value={timeSlot ?? ''}
		onselect={(newValue) => onSlotChange(newValue as TimeSlot)}
	/>

	<button
		type="button"
		onclick={toggleExact}
		class="inline-flex items-center gap-2 text-sm font-medium text-status-planned transition-colors hover:text-status-idea"
	>
		<Clock class="h-4 w-4" aria-hidden="true" />
		{showExact ? 'Pontos időpont elrejtése' : 'Megadnék pontos időpontot is'}
	</button>

	{#if showExact}
		<input
			type="time"
			value={exact ?? ''}
			oninput={(event) => onExactChange((event.currentTarget as HTMLInputElement).value || null)}
			class="w-full rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
		/>
	{/if}
</div>
