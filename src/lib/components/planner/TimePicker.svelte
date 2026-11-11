<script lang="ts">
	import { untrack } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { slide, fly } from 'svelte/transition';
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
	const initialTime = untrack(() => exact?.split(':') ?? []);
	let selectedHour = $state(initialTime[0] ?? '18');
	let selectedMinute = $state(initialTime[1] ?? '00');
	let hourWheel = $state<HTMLDivElement | undefined>();
	let minuteWheel = $state<HTMLDivElement | undefined>();
	let wheelsReady = $state(false);
	let hourScrollTimer: ReturnType<typeof setTimeout> | undefined;
	let minuteScrollTimer: ReturnType<typeof setTimeout> | undefined;
	const wheelRowHeight = 40;
	const wheelVisibleRows = 5;
	const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'));
	const minutes = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'));

	$effect(() => {
		if (!showExact || !hourWheel || !minuteWheel) return;
		wheelsReady = false;
		const hour = untrack(() => selectedHour);
		const minute = untrack(() => selectedMinute);
		const frame = requestAnimationFrame(() => {
			hourWheel!.scrollTop = Number(hour) * wheelRowHeight;
			minuteWheel!.scrollTop = Number(minute) * wheelRowHeight;
			requestAnimationFrame(() => (wheelsReady = true));
		});
		return () => cancelAnimationFrame(frame);
	});

	function toggleExact() {
		showExact = !showExact;
		if (!showExact) {
			wheelsReady = false;
			selectedHour = '18';
			selectedMinute = '00';
			onExactChange(null);
		}
	}

	function updateExactTime() {
		onExactChange(`${selectedHour}:${selectedMinute}`);
	}

	function handleWheelScroll(kind: 'hour' | 'minute') {
		if (!wheelsReady) return;
		const wheel = kind === 'hour' ? hourWheel : minuteWheel;
		if (!wheel) return;
		const timer = kind === 'hour' ? hourScrollTimer : minuteScrollTimer;
		if (timer) clearTimeout(timer);
		const newTimer = setTimeout(() => {
			const index = Math.max(
				0,
				Math.min(
					(kind === 'hour' ? hours : minutes).length - 1,
					Math.round(wheel.scrollTop / wheelRowHeight)
				)
			);
			const value = (kind === 'hour' ? hours : minutes)[index];
			if (kind === 'hour') selectedHour = value;
			else selectedMinute = value;
			updateExactTime();
		}, 80);

		if (kind === 'hour') hourScrollTimer = newTimer;
		else minuteScrollTimer = newTimer;
	}

	function selectWheelValue(kind: 'hour' | 'minute', index: number) {
		const wheel = kind === 'hour' ? hourWheel : minuteWheel;
		if (!wheel) return;
		wheel.scrollTo({
			top: index * wheelRowHeight,
			behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
		});
	}

	function handleWheelKeydown(event: KeyboardEvent, kind: 'hour' | 'minute') {
		const values = kind === 'hour' ? hours : minutes;
		const current = Number(kind === 'hour' ? selectedHour : selectedMinute);
		const next =
			event.key === 'ArrowUp'
				? Math.max(0, current - 1)
				: event.key === 'ArrowDown'
					? Math.min(values.length - 1, current + 1)
					: event.key === 'Home'
						? 0
						: event.key === 'End'
							? values.length - 1
							: null;
		if (next === null) return;
		event.preventDefault();
		selectWheelValue(kind, next);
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
		<div
			class="space-y-2"
			in:slide={{ duration: 220, easing: cubicOut }}
			out:slide={{ duration: 160, easing: cubicOut }}
		>
			<span class="block text-sm font-medium text-text-secondary"
				>Pontos idő (24 órás formátum)</span
			>
			<div
				class="time-wheels"
				style={`--wheel-rows: ${wheelVisibleRows}`}
				in:fly={{ y: 8, duration: 220, easing: cubicOut }}
			>
				<div class="wheel-column">
					<span class="sr-only" id="exact-time-hour-label">Óra</span>
					<div
						bind:this={hourWheel}
						class="time-wheel"
						role="listbox"
						aria-labelledby="exact-time-hour-label"
						aria-label="Óra"
						tabindex="0"
						onscroll={() => handleWheelScroll('hour')}
						onkeydown={(event) => handleWheelKeydown(event, 'hour')}
					>
						{#each hours as hour, index (hour)}
							<button
								type="button"
								role="option"
								aria-selected={selectedHour === hour}
								class:chosen={selectedHour === hour}
								class="wheel-option"
								onclick={() => selectWheelValue('hour', index)}
							>
								{hour}
							</button>
						{/each}
					</div>
				</div>
				<span class="wheel-colon" aria-hidden="true">:</span>
				<div class="wheel-column">
					<span class="sr-only" id="exact-time-minute-label">Perc</span>
					<div
						bind:this={minuteWheel}
						class="time-wheel"
						role="listbox"
						aria-labelledby="exact-time-minute-label"
						aria-label="Perc"
						tabindex="0"
						onscroll={() => handleWheelScroll('minute')}
						onkeydown={(event) => handleWheelKeydown(event, 'minute')}
					>
						{#each minutes as minute, index (minute)}
							<button
								type="button"
								role="option"
								aria-selected={selectedMinute === minute}
								class:chosen={selectedMinute === minute}
								class="wheel-option"
								onclick={() => selectWheelValue('minute', index)}
							>
								{minute}
							</button>
						{/each}
					</div>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.time-wheels {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: min(100%, 20rem);
		height: calc(var(--wheel-rows) * 2.5rem);
		margin-inline: auto;
		overflow: hidden;
		border: 1px solid var(--border-subtle);
		border-radius: 1rem;
		background: var(--surface-1);
		box-shadow: var(--shadow-soft);
	}

	.time-wheels::after {
		position: absolute;
		inset-inline: 0.5rem;
		top: 50%;
		height: 2.5rem;
		transform: translateY(-50%);
		border-block: 1px solid var(--border-subtle);
		border-radius: 0.5rem;
		background: var(--surface-2);
		content: '';
		pointer-events: none;
	}

	.wheel-column {
		position: relative;
		z-index: 1;
		width: 5rem;
		height: 100%;
		overflow: hidden;
	}

	.time-wheel {
		width: 100%;
		height: 100%;
		overflow-y: auto;
		scroll-snap-type: y mandatory;
		scrollbar-width: none;
		overscroll-behavior-y: contain;
		padding-block: calc((var(--wheel-rows) - 1) * 1.25rem);
		mask-image: linear-gradient(to bottom, transparent, black 25%, black 75%, transparent);
	}

	.time-wheel::-webkit-scrollbar {
		display: none;
	}

	.wheel-option {
		display: flex;
		width: 100%;
		height: 2.5rem;
		align-items: center;
		justify-content: center;
		scroll-snap-align: center;
		border: 0;
		background: transparent;
		color: var(--text-primary);
		font-size: 1.25rem;
		font-variant-numeric: tabular-nums;
		transition:
			color 150ms ease,
			opacity 150ms ease,
			transform 150ms ease;
		cursor: pointer;
	}

	.wheel-option:not(.chosen) {
		opacity: 0.48;
	}

	.wheel-option.chosen {
		color: var(--color-status-planned);
		font-weight: 700;
		transform: scale(1.08);
	}

	.time-wheel:focus-visible {
		outline: 2px solid var(--color-status-planned);
		outline-offset: -2px;
	}

	.wheel-colon {
		position: relative;
		z-index: 2;
		color: var(--text-secondary);
		font-size: 1.25rem;
		font-weight: 700;
	}

	@media (prefers-reduced-motion: reduce) {
		.wheel-option {
			transition: none;
		}
		.time-wheel {
			scroll-behavior: auto;
		}
	}
</style>
