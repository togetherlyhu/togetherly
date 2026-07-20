<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import VersionBadge from './VersionBadge.svelte';
	import CategoryBadge from './CategoryBadge.svelte';
	import type { ChangelogEntryRecord } from '$lib/server/db/schema';

	interface Props {
		entries: (ChangelogEntryRecord & { renderedContent?: string | null })[];
	}

	let { entries }: Props = $props();

	function formatDate(date: Date | null): string {
		if (!date) return '';
		return new Date(date).toLocaleDateString('hu-HU', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}

	function groupByVersion(items: typeof entries) {
		const groups = new SvelteMap<string, typeof entries>();
		for (const item of items) {
			const existing = groups.get(item.version) ?? [];
			existing.push(item);
			groups.set(item.version, existing);
		}
		return Array.from(groups.entries());
	}

	const versionGroups = $derived(groupByVersion(entries));
</script>

<div class="timeline">
	{#each versionGroups as [version, items], groupIndex (version)}
		<div class="timeline-group" style="animation-delay: {groupIndex * 0.15}s">
			<div class="timeline-node">
				<div class="node-dot"></div>
				<div class="node-line"></div>
			</div>
			<div class="timeline-content">
				<div class="version-header">
					<VersionBadge {version} size="lg" />
					{#if items[0]?.publishedAt}
						<span class="version-date">{formatDate(items[0].publishedAt)}</span>
					{/if}
				</div>
				<div class="version-entries">
					{#each items as entry (entry.id)}
						<div class="timeline-entry">
							<div class="entry-header">
								<CategoryBadge category={entry.category} icon={entry.icon} size="sm" />
								<h3 class="entry-title">{entry.title}</h3>
							</div>
							{#if entry.shortDescription}
								<p class="entry-description">{entry.shortDescription}</p>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{/each}
</div>

<style>
	.timeline {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.timeline-group {
		display: flex;
		gap: 1.5rem;
		position: relative;
		animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.timeline-node {
		display: flex;
		flex-direction: column;
		align-items: center;
		flex-shrink: 0;
		width: 20px;
	}

	.node-dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		box-shadow: 0 0 0 3px var(--color-blush-100);
		flex-shrink: 0;
		margin-top: 0.25rem;
	}

	.node-line {
		width: 2px;
		flex: 1;
		background: linear-gradient(to bottom, var(--color-blush-200), transparent);
		margin-top: 0.375rem;
	}

	.timeline-group:last-child .node-line {
		display: none;
	}

	.timeline-content {
		flex: 1;
		padding-bottom: 2rem;
	}

	.version-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.version-date {
		font-size: 0.8rem;
		color: var(--text-muted);
	}

	.version-entries {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.timeline-entry {
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		border-radius: 12px;
		padding: 1rem;
		transition: border-color 0.2s;
	}

	.timeline-entry:hover {
		border-color: var(--color-blush-200);
	}

	.entry-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.375rem;
	}

	.entry-title {
		font-family: var(--font-serif);
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-primary);
	}

	.entry-description {
		font-size: 0.85rem;
		color: var(--text-secondary);
		line-height: 1.5;
	}

	@keyframes fadeInUp {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.timeline-group {
			animation: none;
		}
	}
</style>
