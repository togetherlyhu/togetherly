<script lang="ts">
	interface Props {
		content: string;
		class?: string;
	}

	let { content, class: className = '' }: Props = $props();

	function renderHTML(node: HTMLElement) {
		node.innerHTML = content;
	}
</script>

<div use:renderHTML class="changelog-markdown {className}"></div>

<style>
	.changelog-markdown :global(h1) {
		font-family: var(--font-serif);
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 1.5rem 0 0.75rem;
		line-height: 1.3;
	}
	.changelog-markdown :global(h2) {
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 1.25rem 0 0.5rem;
		line-height: 1.35;
	}
	.changelog-markdown :global(h3) {
		font-family: var(--font-serif);
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 1rem 0 0.5rem;
		line-height: 1.4;
	}
	.changelog-markdown :global(h4),
	.changelog-markdown :global(h5),
	.changelog-markdown :global(h6) {
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0.75rem 0 0.375rem;
	}
	.changelog-markdown :global(p) {
		color: var(--text-secondary);
		line-height: 1.7;
		margin: 0 0 0.75rem;
		font-size: 0.95rem;
	}
	.changelog-markdown :global(ul),
	.changelog-markdown :global(ol) {
		color: var(--text-secondary);
		margin: 0 0 0.75rem;
		padding-left: 1.5rem;
		line-height: 1.7;
		font-size: 0.95rem;
	}
	.changelog-markdown :global(li) {
		margin: 0.25rem 0;
	}
	.changelog-markdown :global(li::marker) {
		color: var(--color-blush-400);
	}
	.changelog-markdown :global(strong) {
		font-weight: 600;
		color: var(--text-primary);
	}
	.changelog-markdown :global(em) {
		font-style: italic;
	}
	.changelog-markdown :global(code) {
		font-family: 'Geist Mono', monospace;
		font-size: 0.85em;
		background: var(--border-muted);
		color: var(--color-blush-600);
		padding: 0.15em 0.4em;
		border-radius: 5px;
	}
	.changelog-markdown :global(pre) {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 12px;
		padding: 1rem;
		overflow-x: auto;
		margin: 0 0 0.75rem;
	}
	.changelog-markdown :global(pre code) {
		background: none;
		padding: 0;
		color: var(--text-primary);
		font-size: 0.85rem;
	}
	.changelog-markdown :global(blockquote) {
		border-left: 3px solid var(--color-blush-300);
		margin: 0 0 0.75rem;
		padding: 0.5rem 1rem;
		background: var(--color-blush-50);
		border-radius: 0 8px 8px 0;
		color: var(--text-secondary);
	}
	.changelog-markdown :global(blockquote p) {
		margin: 0;
	}
	.changelog-markdown :global(a) {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 2px;
		transition: color 0.2s;
	}
	.changelog-markdown :global(a:hover) {
		color: var(--accent-hover);
	}
	.changelog-markdown :global(hr) {
		border: none;
		border-top: 1px solid var(--border);
		margin: 1.25rem 0;
	}
	.changelog-markdown :global(table) {
		width: 100%;
		border-collapse: collapse;
		margin: 0 0 0.75rem;
		font-size: 0.9rem;
	}
	.changelog-markdown :global(th) {
		text-align: left;
		font-weight: 600;
		color: var(--text-primary);
		padding: 0.5rem 0.75rem;
		border-bottom: 2px solid var(--border);
	}
	.changelog-markdown :global(td) {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--border);
		color: var(--text-secondary);
	}
	.changelog-markdown :global(tr:last-child td) {
		border-bottom: none;
	}
	.changelog-markdown :global(img) {
		max-width: 100%;
		border-radius: 12px;
		margin: 0.5rem 0;
	}
	.changelog-markdown :global(input[type='checkbox']) {
		accent-color: var(--color-blush-500);
		margin-right: 0.5rem;
	}
</style>
