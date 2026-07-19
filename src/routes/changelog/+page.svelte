<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import ChangelogCard from '$lib/components/changelog/ChangelogCard.svelte';
	import VersionTimeline from '$lib/components/changelog/VersionTimeline.svelte';
	import { ArrowDown, Sparkles, List, Clock } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let viewMode = $state<'list' | 'timeline'>('list');

	function selectCategory(cat: string | null) {
		const url = new URL($page.url);
		if (cat) {
			url.searchParams.set('category', cat);
		} else {
			url.searchParams.delete('category');
		}
		url.searchParams.delete('cursor');
		goto(url.toString());
	}

	function loadMore() {
		if (data.nextCursor) {
			const url = new URL($page.url);
			url.searchParams.set('cursor', data.nextCursor);
			goto(url.toString());
		}
	}
</script>

<svelte:head>
	<title>Változásnapló — Togetherly</title>
	<meta
		name="description"
		content="Ismerd meg a Togetherly legújabb frissítéseit, fejlesztéseit és javításait."
	/>
</svelte:head>

<div class="changelog-page">
	<div class="changelog-hero">
		<div class="hero-badge">
			<Sparkles class="h-4 w-4" />
			<span>Frissítések</span>
		</div>
		<h1 class="hero-title">Változásnapló</h1>
		<p class="hero-subtitle">
			Kövesd nyomon a Togetherly legújabb fejlesztéseit és javításait.
		</p>
	</div>

	<div class="changelog-container">
		{#if data.categories.length > 0}
			<div class="category-filters">
				<button
					class="category-chip"
					class:active={data.currentCategory === null}
					onclick={() => selectCategory(null)}
				>
					Összes
				</button>
				{#each data.categories as cat}
					<button
						class="category-chip"
						class:active={data.currentCategory === cat.value}
						onclick={() => selectCategory(cat.value)}
					>
						<span aria-hidden="true">{cat.icon}</span>
						{cat.label}
					</button>
				{/each}
			</div>
		{/if}

		{#if data.entries.length === 0}
			<AnimatedCard>
				<div class="empty-state">
					<p class="text-lg font-medium text-ink-600">Még nincsenek publikus bejegyzések.</p>
					<p class="text-sm text-ink-400">Hamarosan érkeznek az első frissítések!</p>
				</div>
			</AnimatedCard>
		{:else}
			<div class="view-toggle">
				<button
					class="toggle-btn"
					class:active={viewMode === 'list'}
					onclick={() => (viewMode = 'list')}
					aria-label="Lista nézet"
				>
					<List class="h-4 w-4" />
				</button>
				<button
					class="toggle-btn"
					class:active={viewMode === 'timeline'}
					onclick={() => (viewMode = 'timeline')}
					aria-label="Idővonal nézet"
				>
					<Clock class="h-4 w-4" />
				</button>
			</div>

			{#if viewMode === 'list'}
				<div class="entries-list">
					{#each data.entries as entry, index (entry.id)}
						<ChangelogCard {entry} {index} />
					{/each}
				</div>
			{:else}
				<VersionTimeline entries={data.entries} />
			{/if}

			{#if data.hasMore}
				<div class="flex justify-center">
					<AnimatedButton variant="secondary" onclick={loadMore}>
						<ArrowDown class="h-4 w-4" />
						További bejegyzések
					</AnimatedButton>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.changelog-page {
		min-height: 100vh;
		background: var(--page-gradient);
	}

	.changelog-hero {
		text-align: center;
		padding: 4rem 1.5rem 2rem;
	}

	.hero-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.375rem 0.875rem;
		background: linear-gradient(135deg, var(--color-blush-50), var(--color-rosegold-300) / 30%);
		border: 1px solid var(--color-blush-200);
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--color-blush-600);
		margin-bottom: 1rem;
	}

	.hero-title {
		font-family: var(--font-serif);
		font-size: 2.5rem;
		font-weight: 700;
		color: var(--text-primary);
		margin-bottom: 0.75rem;
		line-height: 1.2;
	}

	.hero-subtitle {
		font-size: 1.05rem;
		color: var(--text-secondary);
		max-width: 480px;
		margin: 0 auto;
		line-height: 1.6;
	}

	.changelog-container {
		max-width: 720px;
		margin: 0 auto;
		padding: 0 1.5rem 4rem;
	}

	.category-filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
		margin-bottom: 2rem;
	}

	.category-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border: 1.5px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.85rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.category-chip:hover {
		border-color: var(--color-blush-300);
		color: var(--color-blush-600);
		background: var(--color-blush-50);
	}

	.category-chip.active {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
		border-color: transparent;
		box-shadow: var(--shadow-glow);
	}

	.entries-list {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.empty-state {
		text-align: center;
		padding: 2rem;
	}

	.view-toggle {
		display: flex;
		justify-content: flex-end;
		gap: 0.25rem;
		margin-bottom: 1.5rem;
	}

	.toggle-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		border: 1.5px solid var(--border);
		border-radius: 0.5rem;
		background: var(--surface);
		color: var(--text-muted);
		cursor: pointer;
		transition: all 0.15s;
	}

	.toggle-btn:hover {
		border-color: var(--color-blush-300);
		color: var(--color-blush-600);
	}

	.toggle-btn.active {
		background: var(--color-blush-50);
		border-color: var(--color-blush-400);
		color: var(--color-blush-600);
	}

	@media (prefers-reduced-motion: reduce) {
		.category-chip {
			transition: none;
		}
	}
</style>
