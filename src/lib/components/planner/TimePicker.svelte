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
		class="inline-flex items-center gap-2 text-sm font-medium text-blush-600 transition-colors hover:text-blush-700"
	>
		<Clock class="h-4 w-4" aria-hidden="true" />
		{showExact ? 'Pontos időpont elrejtése' : 'Megadnék pontos időpontot is'}
	</button>

	{#if showExact}
		<input
			type="time"
			value={exact ?? ''}
			oninput={(event) => onExactChange((event.currentTarget as HTMLInputElement).value || null)}
			class="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base text-ink-900 shadow-soft focus:border-blush-400 focus:outline-none"
		/>
	{/if}
</div>
