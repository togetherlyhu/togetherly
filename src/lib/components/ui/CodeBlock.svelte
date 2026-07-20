<script lang="ts">
	import { Copy, Check } from 'lucide-svelte';

	let {
		code,
		language: _language = 'text',
		label
	}: { code: string; language?: string; label?: string } = $props();

	let copied = $state(false);

	async function copyToClipboard() {
		try {
			await navigator.clipboard.writeText(code);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// Ignore
		}
	}
</script>

<div class="code-block">
	{#if label}
		<div class="code-header">
			<span class="code-label">{label}</span>
			<button type="button" class="copy-btn" onclick={copyToClipboard}>
				{#if copied}
					<Check class="h-3.5 w-3.5 text-green-600" />
				{:else}
					<Copy class="h-3.5 w-3.5" />
				{/if}
			</button>
		</div>
	{/if}
	<pre class="code-pre"><code>{code}</code></pre>
</div>

<style>
	.code-block {
		border-radius: 10px;
		border: 1px solid var(--border);
		overflow: hidden;
	}

	.code-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.375rem 0.75rem;
		background: var(--bg-secondary);
		border-bottom: 1px solid var(--border);
	}

	.code-label {
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.copy-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.25rem;
		border: none;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		border-radius: 4px;
		transition: all 0.2s;
	}

	.copy-btn:hover {
		background: var(--color-mist-100);
		color: var(--text-primary);
	}

	.code-pre {
		margin: 0;
		padding: 0.75rem;
		overflow-x: auto;
		background: var(--bg-secondary);
		font-size: 0.75rem;
		line-height: 1.6;
		color: var(--text-primary);
	}

	code {
		font-family: 'Geist Mono', ui-monospace, monospace;
	}
</style>
