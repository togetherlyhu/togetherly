<script lang="ts">
	import { onMount } from 'svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import VersionBadge from '$lib/components/changelog/VersionBadge.svelte';
	import CategoryBadge from '$lib/components/changelog/CategoryBadge.svelte';
	import { Sparkles, ArrowRight } from 'lucide-svelte';
	import type { ChangelogEntryRecord } from '$lib/server/db/schema';

	type Entry = ChangelogEntryRecord & { renderedContent?: string | null };

	let entries = $state<Entry[]>([]);
	let loaded = $state(false);

	onMount(async () => {
		try {
			const res = await fetch('/api/changelog/latest?limit=3');
			if (res.ok) {
				const data = await res.json();
				entries = data.entries ?? [];
			}
		} catch {}
		loaded = true;
	});

	function formatDate(date: Date | null): string {
		if (!date) return '';
		return new Date(date).toLocaleDateString('hu-HU', {
			month: 'short',
			day: 'numeric'
		});
	}
</script>

{#if loaded && entries.length > 0}
	<section class="relative mx-auto max-w-5xl px-6 pb-20">
		<div class="mb-8 text-center">
			<div class="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blush-50 to-rosegold-300/30 px-3 py-1 text-xs font-medium text-blush-600 mb-3">
				<Sparkles class="h-3.5 w-3.5" />
				Frissítések
			</div>
			<h2 class="font-serif text-3xl text-ink-900 sm:text-4xl">Mi újság?</h2>
			<p class="mt-2 text-ink-600">A legújabb fejlesztések és javítások.</p>
		</div>

		<div class="grid gap-5 sm:grid-cols-3">
			{#each entries as entry, index (entry.id)}
				<a href="/changelog/{entry.slug}" class="changelog-preview-card" style="animation-delay: {index * 0.1}s">
					<div class="flex flex-wrap items-center gap-1.5">
						<VersionBadge version={entry.version} size="sm" />
						<CategoryBadge category={entry.category} icon={entry.icon} size="sm" />
					</div>
					<h3 class="card-title">{entry.title}</h3>
					{#if entry.shortDescription}
						<p class="card-desc">{entry.shortDescription}</p>
					{/if}
					<span class="card-date">{formatDate(entry.publishedAt)}</span>
				</a>
			{/each}
		</div>

		<div class="mt-8 text-center">
			<AnimatedButton href="/changelog" variant="secondary">
				Az összes változás megtekintése
				<ArrowRight class="h-4 w-4" />
			</AnimatedButton>
		</div>
	</section>
{/if}

<style>
	.changelog-preview-card {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1.25rem;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		border-radius: 16px;
		text-decoration: none;
		transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
		box-shadow: var(--shadow-card);
		animation: cardFadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.changelog-preview-card:hover {
		box-shadow: var(--shadow-glow);
		transform: translateY(-2px);
		border-color: var(--color-blush-200);
	}

	.card-title {
		font-family: var(--font-serif);
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary);
		line-height: 1.3;
	}

	.card-desc {
		font-size: 0.8rem;
		color: var(--text-secondary);
		line-height: 1.5;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card-date {
		font-size: 0.75rem;
		color: var(--text-muted);
		margin-top: auto;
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
		.changelog-preview-card {
			animation: none;
		}
		.changelog-preview-card:hover {
			transform: none;
		}
	}
</style>
