<script lang="ts">
	import ChangelogCard from '$lib/components/changelog/ChangelogCard.svelte';
	import VersionTimeline from '$lib/components/changelog/VersionTimeline.svelte';
	import { ArrowLeft, ChevronLeft, ChevronRight, Clock, Github, List } from 'lucide-svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let viewMode = $state<'list' | 'timeline'>('list');

	const pages = $derived.by(() => {
		const total = data.pageCount;
		const current = data.page;
		const out: Array<number | '...'> = [];
		for (let i = 1; i <= total; i++) {
			if (i === 1 || i === total || Math.abs(i - current) <= 1) {
				out.push(i);
			} else if (out[out.length - 1] !== '...') {
				out.push('...');
			}
		}
		return out;
	});

	function pageHref(p: number) {
		return p <= 1 ? '/changelog' : `/changelog?page=${p}`;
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
		<div class="hero-top">
			<a href="/" class="back-link">
				<ArrowLeft class="h-4 w-4" />
				Vissza a főoldalra
			</a>
			<a
				href="https://github.com/togetherlyhu/togetherly"
				class="github-link"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="Togetherly GitHub"
			>
				<Github class="h-4 w-4" />
				<span>GitHub</span>
			</a>
		</div>
		<h1 class="hero-title">Változásnapló</h1>
		<p class="hero-subtitle">Kövesd nyomon a Togetherly legújabb fejlesztéseit és javításait.</p>
	</div>

	<div class="changelog-container">
		{#if data.entries.length === 0}
			<EmptyState
				title="Még nincsenek publikus bejegyzések"
				description="Hamarosan érkeznek az első frissítések!"
			/>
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

			{#if data.pageCount > 1}
				<nav class="pagination" aria-label="Oldalak">
					{#if data.page > 1}
						<a class="page-nav" href={pageHref(data.page - 1)} aria-label="Előző oldal">
							<ChevronLeft class="h-4 w-4" />
							<span>Előző</span>
						</a>
					{:else}
						<span class="page-nav disabled" aria-disabled="true">
							<ChevronLeft class="h-4 w-4" />
							<span>Előző</span>
						</span>
					{/if}

					<div class="page-numbers">
						{#each pages as p, i (p === '...' ? `ellipsis-${i}` : p)}
							{#if p === '...'}
								<span class="page-ellipsis" aria-hidden="true">…</span>
							{:else}
								<a
									class="page-number"
									class:active={p === data.page}
									href={pageHref(p)}
									aria-current={p === data.page ? 'page' : undefined}
								>
									{p}
								</a>
							{/if}
						{/each}
					</div>

					{#if data.page < data.pageCount}
						<a class="page-nav" href={pageHref(data.page + 1)} aria-label="Következő oldal">
							<span>Következő</span>
							<ChevronRight class="h-4 w-4" />
						</a>
					{:else}
						<span class="page-nav disabled" aria-disabled="true">
							<span>Következő</span>
							<ChevronRight class="h-4 w-4" />
						</span>
					{/if}
				</nav>
				<p class="page-status">{data.page}. / {data.pageCount} oldal</p>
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

	.hero-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		max-width: 720px;
		margin: 0 auto 2.5rem;
	}

	.back-link,
	.github-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.85rem;
		color: var(--text-muted);
		text-decoration: none;
		transition: color 0.2s;
	}

	.back-link:hover,
	.github-link:hover {
		color: var(--accent);
	}

	.changelog-container {
		max-width: 720px;
		margin: 0 auto;
		padding: 0 1.5rem 4rem;
	}

	.entries-list {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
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

	.pagination {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 2rem;
		flex-wrap: wrap;
	}

	.page-numbers {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex-wrap: wrap;
		justify-content: center;
	}

	.page-nav,
	.page-number {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		min-width: 2.25rem;
		height: 2.25rem;
		padding: 0 0.75rem;
		border: 1.5px solid var(--border);
		border-radius: 0.75rem;
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.85rem;
		font-weight: 500;
		text-decoration: none;
		transition: all 0.15s;
	}

	.page-number {
		padding: 0;
	}

	.page-nav:hover,
	.page-number:hover {
		border-color: var(--color-blush-300);
		color: var(--color-blush-600);
		background: var(--color-blush-50);
	}

	.page-number.active {
		background: var(--color-blush-50);
		border-color: var(--color-blush-400);
		color: var(--color-blush-600);
		font-weight: 600;
	}

	.page-nav.disabled {
		opacity: 0.45;
		pointer-events: none;
	}

	.page-ellipsis {
		min-width: 1.5rem;
		text-align: center;
		color: var(--text-muted);
		font-size: 0.9rem;
	}

	.page-status {
		margin-top: 0.75rem;
		text-align: center;
		font-size: 0.8rem;
		color: var(--text-muted);
	}
</style>
