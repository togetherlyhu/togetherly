<script lang="ts">
	import VersionBadge from '$lib/components/changelog/VersionBadge.svelte';
	import CategoryBadge from '$lib/components/changelog/CategoryBadge.svelte';
	import MarkdownRenderer from '$lib/components/changelog/MarkdownRenderer.svelte';
	import { ArrowLeft, Calendar } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	$effect(() => {
		if (typeof document === 'undefined') return;
		const existing = document.querySelector('script[type="application/ld+json"]');
		if (existing) existing.remove();
		const script = document.createElement('script');
		script.type = 'application/ld+json';
		script.textContent = JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Article',
			headline: data.entry.title,
			description: data.seo.description,
			datePublished: data.seo.publishedTime,
			dateModified: data.seo.modifiedTime,
			author: { '@type': 'Organization', name: 'Togetherly' },
			publisher: { '@type': 'Organization', name: 'Togetherly' }
		});
		document.head.appendChild(script);
	});

	function formatDate(date: Date | null): string {
		if (!date) return '';
		return new Date(date).toLocaleDateString('hu-HU', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>{data.seo.title}</title>
	<meta name="description" content={data.seo.description} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={data.entry.title} />
	<meta property="og:description" content={data.seo.description} />
	<meta property="og:url" content={data.seo.url} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={data.entry.title} />
	<meta name="twitter:description" content={data.seo.description} />
	{#if data.seo.publishedTime}
		<meta property="article:published_time" content={data.seo.publishedTime} />
	{/if}
	{#if data.seo.modifiedTime}
		<meta property="article:modified_time" content={data.seo.modifiedTime} />
	{/if}
	<link rel="canonical" href={data.seo.url} />
</svelte:head>

<div class="changelog-detail-page">
	<div class="detail-container">
		<a href="/changelog" class="back-link">
			<ArrowLeft class="h-4 w-4" />
			Vissza a változásnaplóhoz
		</a>

		<article class="article">
			<header class="article-header">
				<div class="flex flex-wrap items-center gap-2">
					<VersionBadge version={data.entry.version} size="lg" />
					<CategoryBadge category={data.entry.category} icon={data.entry.icon} />
					{#if data.entry.featured}
						<span
							class="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
						>
							⭐ Kiemelt
						</span>
					{/if}
				</div>

				<h1 class="article-title">{data.entry.title}</h1>

				{#if data.entry.shortDescription}
					<p class="article-description">{data.entry.shortDescription}</p>
				{/if}

				<div class="article-meta">
					<Calendar class="h-4 w-4" />
					<time datetime={data.entry.publishedAt?.toISOString()}>
						{formatDate(data.entry.publishedAt)}
					</time>
				</div>
			</header>

			{#if data.renderedContent}
				<div class="article-content">
					<MarkdownRenderer content={data.renderedContent} />
				</div>
			{/if}
		</article>
	</div>
</div>

<style>
	.changelog-detail-page {
		min-height: 100vh;
		background: var(--page-gradient);
	}

	.detail-container {
		max-width: 720px;
		margin: 0 auto;
		padding: 2rem 1.5rem 4rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.85rem;
		color: var(--text-muted);
		text-decoration: none;
		margin-bottom: 2rem;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--accent);
	}

	.article {
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		border-radius: 20px;
		padding: 2.5rem;
		box-shadow: var(--shadow-card);
	}

	.article-header {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin-bottom: 2rem;
		padding-bottom: 1.5rem;
		border-bottom: 1px solid var(--border);
	}

	.article-title {
		font-family: var(--font-serif);
		font-size: 2rem;
		font-weight: 700;
		color: var(--text-primary);
		line-height: 1.25;
	}

	.article-description {
		font-size: 1.05rem;
		color: var(--text-secondary);
		line-height: 1.6;
	}

	.article-meta {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.85rem;
		color: var(--text-muted);
	}

	.article-content {
		line-height: 1.7;
	}

	@media (max-width: 640px) {
		.article {
			padding: 1.5rem;
			border-radius: 16px;
		}

		.article-title {
			font-size: 1.5rem;
		}
	}
</style>
