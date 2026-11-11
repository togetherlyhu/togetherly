<script lang="ts">
	import { ChevronLeft, ChevronRight } from 'lucide-svelte';
	import { untrack } from 'svelte';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import { cn } from '$lib/utils/cn';
	import { todayIsoDate } from '$lib/utils/date';

	interface Props {
		value: string | null;
		onSelect: (isoDate: string) => void;
	}

	let { value, onSelect }: Props = $props();

	const MONTH_NAMES = [
		'január',
		'február',
		'március',
		'április',
		'május',
		'június',
		'július',
		'augusztus',
		'szeptember',
		'október',
		'november',
		'december'
	];
	const WEEKDAY_LABELS = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];

	const min = todayIsoDate();

	function parseIso(iso: string) {
		const [year, month, day] = iso.split('-').map(Number);
		return { year, month: month - 1, day };
	}

	const initial = untrack(() => parseIso(value ?? min));
	let viewYear = $state(initial.year);
	let viewMonth = $state(initial.month);

	function toIso(year: number, month: number, day: number): string {
		return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
	}

	function daysInMonth(year: number, month: number): number {
		return new Date(year, month + 1, 0).getDate();
	}

	/** 0 = Monday ... 6 = Sunday (Hungarian weeks start on Monday). */
	function mondayFirstWeekday(year: number, month: number, day: number): number {
		const jsDay = new Date(year, month, day).getDay();
		return (jsDay + 6) % 7;
	}

	const calendarDays = $derived.by(() => {
		const total = daysInMonth(viewYear, viewMonth);
		const leading = mondayFirstWeekday(viewYear, viewMonth, 1);
		const days: (number | null)[] = Array.from({ length: leading }, () => null);
		for (let day = 1; day <= total; day++) days.push(day);
		return days;
	});

	function goToPrevMonth() {
		if (viewMonth === 0) {
			viewMonth = 11;
			viewYear -= 1;
		} else {
			viewMonth -= 1;
		}
	}

	function goToNextMonth() {
		if (viewMonth === 11) {
			viewMonth = 0;
			viewYear += 1;
		} else {
			viewMonth += 1;
		}
	}

	function isPast(day: number): boolean {
		return toIso(viewYear, viewMonth, day) < min;
	}
	function isSelected(day: number): boolean {
		return value === toIso(viewYear, viewMonth, day);
	}
	function isToday(day: number): boolean {
		return min === toIso(viewYear, viewMonth, day);
	}
</script>

<div class="w-full rounded-2xl border border-border-subtle bg-surface-1 p-5 shadow-card">
	<div class="mb-4 flex items-center justify-between">
		<IconButton icon={ChevronLeft} label="Előző hónap" size="sm" onclick={goToPrevMonth} />
		<p class="font-serif text-lg text-text-primary">{MONTH_NAMES[viewMonth]} {viewYear}</p>
		<IconButton icon={ChevronRight} label="Következő hónap" size="sm" onclick={goToNextMonth} />
	</div>

	<div class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-text-muted">
		{#each WEEKDAY_LABELS as label (label)}
			<span class="py-1">{label}</span>
		{/each}
	</div>

	<div class="grid grid-cols-7 gap-1">
		{#each calendarDays as day, index (index)}
			{#if day === null}
				<span></span>
			{:else}
				<button
					type="button"
					disabled={isPast(day)}
					class:past-day={isPast(day)}
					onclick={() => onSelect(toIso(viewYear, viewMonth, day))}
					class={cn(
						'flex aspect-[2/1] w-full items-center justify-center rounded-xl text-sm font-medium transition-[background-color,color,transform] duration-200',
						'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-text-muted/50',
						isPast(day)
							? 'bg-surface-2 text-text-muted/50'
							: isSelected(day)
								? 'scale-105 bg-gradient-to-b from-status-planned to-status-idea text-white shadow-glow'
								: isToday(day)
									? 'border border-border-strong text-status-planned hover:bg-surface-2'
									: 'text-text-primary hover:bg-surface-2 active:scale-95'
					)}
				>
					{day}
				</button>
			{/if}
		{/each}
	</div>

	<style>
		.past-day {
			color: var(--text-muted) !important;
			background: var(--surface-2);
			opacity: 0.55;
		}
	</style>
</div>
