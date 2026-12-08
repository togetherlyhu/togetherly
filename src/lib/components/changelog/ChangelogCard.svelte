<script lang="ts">
	import type { ChangelogEntryRecord } from '$lib/server/db/schema';
	import VersionBadge from './VersionBadge.svelte';
	import CategoryBadge from './CategoryBadge.svelte';
	import MarkdownRenderer from './MarkdownRenderer.svelte';
	import { ChevronDown } from 'lucide-svelte';

	interface Props {
		entry: ChangelogEntryRecord & { renderedContent?: string | null };
		index?: number;
		expanded?: boolean;
		showFullLink?: boolean;
	}

	let { entry, index = 0, expanded = $bindable(false), showFullLink = true }: Props = $props();

	function formatDate(date: Date | null): string {
		if (!date) return '';
		return new Date(date).toLocaleDateString('hu-HU', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

<article class="changelog-card" style="animation-delay: {index * 0.08}s">
	<div class="card-header">
		<div class="flex flex-wrap items-center gap-2">
			<VersionBadge version={entry.version} />
			<CategoryBadge category={entry.category} icon={entry.icon} />
			{#if entry.featured}
				<span
					class="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700"
				>
					⭐ Kiemelt
				</span>
			{/if}
		</div>

		<h3 class="card-title">{entry.title}</h3>

		{#if entry.shortDescription}
			<p class="card-description">{entry.shortDescription}</p>
		{/if}

		<div class="card-meta">
			<time datetime={entry.publishedAt?.toISOString()}>
				{formatDate(entry.publishedAt ?? entry.createdAt)}
			</time>
		</div>
	</div>

	{#if expanded && entry.renderedContent}
		<div class="card-content">
			<MarkdownRenderer content={entry.renderedContent} />
		</div>
	{/if}

	{#if showFullLink}
		<div class="card-actions">
			<a href="/changelog/{entry.id}" class="read-more-link">
				Tovább a teljes cikkhez
				<ChevronDown class="h-4 w-4" />
			</a>
		</div>
	{/if}
</article>

<style>
	.changelog-card {
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		border-radius: 16px;
		padding: 1.5rem;
		transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
		animation: cardFadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		box-shadow: var(--shadow-card);
	}

	.changelog-card:hover {
		box-shadow: var(--shadow-glow);
		transform: translateY(-2px);
		border-color: var(--color-blush-200);
	}

	.card-header {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.card-title {
		font-family: var(--font-serif);
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-primary);
		line-height: 1.3;
	}

	.card-description {
		font-size: 0.9rem;
		color: var(--text-secondary);
		line-height: 1.6;
	}

	.card-meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--text-muted);
		margin-top: 0.25rem;
	}

	.card-content {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--border);
	}

	.card-actions {
		margin-top: 1rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}

	.read-more-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--accent);
		text-decoration: none;
		transition: color 0.2s;
	}

	.read-more-link :global(svg) {
		transition: transform 0.2s;
	}

	.read-more-link:hover {
		color: var(--accent-hover);
	}

	.read-more-link:hover :global(svg) {
		transform: rotate(-90deg);
	}

	@keyframes cardFadeIn {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.changelog-card {
			animation: none;
		}
		.changelog-card:hover {
			transform: none;
		}
	}
</style>
