<script lang="ts">
	interface Props {
		value: number;
		min?: number;
		max?: number;
		step?: number;
		label?: string;
		formatValue?: (value: number) => string;
		disabled?: boolean;
		id?: string;
	}

	let {
		value = $bindable(),
		min = 0,
		max = 100,
		step = 1,
		label,
		formatValue = (v) => `${v}`,
		disabled = false,
		id
	}: Props = $props();

	const percent = $derived(((value - min) / (max - min)) * 100);
	const sliderId = $derived(id ?? `slider-${crypto.randomUUID()}`);
</script>

<div class="w-full">
	{#if label}
		<div class="mb-3 flex items-center justify-between">
			<label for={sliderId} class="text-sm font-medium text-ink-600">{label}</label>
			<span class="rounded-full bg-blush-100 px-3 py-1 font-serif text-lg text-blush-700">
				{formatValue(value)}
			</span>
		</div>
	{/if}
	<input
		{disabled}
		id={sliderId}
		type="range"
		{min}
		{max}
		{step}
		bind:value
		class="rp2000-slider"
		style:--slider-percent="{percent}%"
	/>
</div>

<style>
	.rp2000-slider {
		-webkit-appearance: none;
		appearance: none;
		width: 100%;
		height: 0.5rem;
		border-radius: 999px;
		background: linear-gradient(
			to right,
			var(--color-blush-500) 0%,
			var(--color-rosegold-500) var(--slider-percent),
			var(--color-mist-200) var(--slider-percent)
		);
		outline: none;
		cursor: pointer;
		transition: box-shadow 200ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.rp2000-slider:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.rp2000-slider::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
		background: var(--surface);
		border: 3px solid var(--color-blush-500);
		box-shadow: 0 2px 8px rgba(43, 34, 48, 0.15);
		transition:
			transform 150ms cubic-bezier(0.16, 1, 0.3, 1),
			border-color 150ms ease;
	}

	.rp2000-slider::-webkit-slider-thumb:hover {
		transform: scale(1.08);
	}

	.rp2000-slider:active::-webkit-slider-thumb {
		transform: scale(1.18);
		border-color: var(--color-rosegold-500);
	}

	.rp2000-slider::-moz-range-thumb {
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 999px;
		background: var(--surface);
		border: 3px solid var(--color-blush-500);
		box-shadow: 0 2px 8px rgba(43, 34, 48, 0.15);
		transition:
			transform 150ms cubic-bezier(0.16, 1, 0.3, 1),
			border-color 150ms ease;
	}

	.rp2000-slider:active::-moz-range-thumb {
		transform: scale(1.18);
		border-color: var(--color-rosegold-500);
	}

	.rp2000-slider::-moz-range-progress {
		height: 0.5rem;
		border-radius: 999px;
		background: linear-gradient(to right, var(--color-blush-500), var(--color-rosegold-500));
	}
</style>
