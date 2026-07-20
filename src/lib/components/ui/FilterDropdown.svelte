<script lang="ts">
	let {
		value = $bindable(''),
		label,
		options,
		onchange
	}: {
		value?: string;
		label: string;
		options: { value: string; label: string }[];
		onchange?: (value: string) => void;
	} = $props();

	function handleChange(event: Event) {
		const newValue = (event.target as HTMLSelectElement).value;
		value = newValue;
		onchange?.(newValue);
	}
</script>

<div class="wrap">
	{#if label}
		<span class="label">{label}</span>
	{/if}
	<div class="select-wrap">
		<select {value} onchange={handleChange} class="select">
			<option value="">Mind</option>
			{#each options as opt (opt.value)}
				<option value={opt.value}>{opt.label}</option>
			{/each}
		</select>
		<svg
			class="chevron"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<polyline points="6 9 12 15 18 9" />
		</svg>
	</div>
</div>

<style>
	.wrap {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.label {
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-muted);
		white-space: nowrap;
	}

	.select-wrap {
		position: relative;
	}

	.select {
		appearance: none;
		display: block;
		height: 42px;
		padding: 0 30px 0 12px;
		border-radius: 10px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.8rem;
		font-family: inherit;
		color: var(--text-primary);
		cursor: pointer;
		outline: none;
		transition: border-color 0.2s;
		line-height: 1;
	}

	.select:focus {
		border-color: var(--color-blush-500);
	}

	.chevron {
		position: absolute;
		right: 8px;
		top: 0;
		bottom: 0;
		margin: auto;
		width: 14px;
		height: 14px;
		color: var(--text-muted);
		pointer-events: none;
	}
</style>
