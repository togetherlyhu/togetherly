<script lang="ts">
	let {
		value = $bindable(''),
		placeholder = 'Keresés...',
		onsearch
	}: {
		value?: string;
		placeholder?: string;
		onsearch?: () => void;
	} = $props();

	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	function handleInput(event: Event) {
		const target = event.target as HTMLInputElement;
		value = target.value;
		if (debounceTimer) clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => onsearch?.(), 300);
	}

	function clear() {
		value = '';
		onsearch?.();
	}
</script>

<div class="wrap">
	<svg
		class="icon"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<circle cx="11" cy="11" r="8" />
		<line x1="21" y1="21" x2="16.65" y2="16.65" />
	</svg>
	<input type="text" {placeholder} value={value ?? ''} oninput={handleInput} class="input" />
	{#if value}
		<button type="button" class="clear" onclick={clear} aria-label="Törlés">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<line x1="18" y1="6" x2="6" y2="18" />
				<line x1="6" y1="6" x2="18" y2="18" />
			</svg>
		</button>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
		width: 100%;
	}

	.icon {
		position: absolute;
		left: 14px;
		top: 0;
		bottom: 0;
		margin: auto;
		width: 16px;
		height: 16px;
		color: var(--text-muted);
		pointer-events: none;
	}

	.input {
		display: block;
		width: 100%;
		height: 42px;
		padding: 0 36px 0 40px;
		border-radius: 10px;
		border: 1px solid var(--border);
		background: var(--surface);
		font-size: 0.875rem;
		font-family: inherit;
		color: var(--text-primary);
		outline: none;
		transition: border-color 0.2s;
	}

	.input:focus {
		border-color: var(--color-blush-500);
		box-shadow: 0 0 0 3px rgba(232, 116, 158, 0.1);
	}

	.input::placeholder {
		color: var(--text-muted);
	}

	.clear {
		position: absolute;
		right: 6px;
		top: 0;
		bottom: 0;
		margin: auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		border-radius: 6px;
		transition: all 0.15s;
	}

	.clear:hover {
		background: var(--color-mist-100);
		color: var(--text-primary);
	}

	.clear svg {
		width: 14px;
		height: 14px;
	}
</style>
