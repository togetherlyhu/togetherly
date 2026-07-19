<script lang="ts">
	let { data, label }: { data: Record<string, unknown> | null; label?: string } = $props();

	let expanded = $state(true);

	function formatJson(obj: unknown): string {
		try {
			return JSON.stringify(obj, null, 2);
		} catch {
			return String(obj);
		}
	}
</script>

{#if data && Object.keys(data).length > 0}
	<div class="json-viewer">
		<button
			type="button"
			class="json-toggle"
			onclick={() => (expanded = !expanded)}
		>
			<span class="chevron" class:open={expanded}>▶</span>
			{label ?? 'JSON'}
		</button>
		{#if expanded}
			<pre class="json-block"><code>{formatJson(data)}</code></pre>
		{/if}
	</div>
{/if}

<style>
	.json-viewer {
		border-radius: 10px;
		border: 1px solid var(--border);
		overflow: hidden;
	}

	.json-toggle {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.5rem 0.75rem;
		background: var(--bg-secondary);
		border: none;
		cursor: pointer;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-secondary);
		text-align: left;
	}

	.chevron {
		font-size: 0.6rem;
		transition: transform 0.2s;
	}

	.chevron.open {
		transform: rotate(90deg);
	}

	.json-block {
		margin: 0;
		padding: 0.75rem;
		overflow-x: auto;
		background: var(--bg-secondary);
		font-size: 0.75rem;
		line-height: 1.5;
		color: var(--text-primary);
	}

	code {
		font-family: 'Geist Mono', ui-monospace, monospace;
	}
</style>
