<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { cubicOut } from 'svelte/easing';
	import { fade, fly } from 'svelte/transition';
	import type { Snippet } from 'svelte';
	import TopNav from '$lib/components/navigation/TopNav.svelte';
	import BottomTabBar from '$lib/components/navigation/BottomTabBar.svelte';
	import UploadDrawer from '$lib/components/upload/UploadDrawer.svelte';
	import UploadProgressPill from '$lib/components/upload/UploadProgressPill.svelte';
	import ChristmasIntro from '$lib/components/christmas/ChristmasIntro.svelte';
	import { resumePersistedUploads, onFilesChanged } from '$lib/client/upload';
	import { Heart } from 'lucide-svelte';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let uploadDrawerOpen = $state(false);
	let mounted = $state(false);
	let reducedMotion = $state(false);
	const tabPaths = new Set([
		'/dashboard',
		'/dashboard/calendar',
		'/dashboard/plans',
		'/dashboard/together',
		'/plan',
		'/dashboard/gallery'
	]);
	const tabTransitionKey = $derived(
		[...tabPaths].some(
			(path) => page.url.pathname === path || page.url.pathname.startsWith(`${path}/`)
		)
			? page.url.pathname
			: null
	);

	onMount(() => {
		resumePersistedUploads();
		mounted = true;
		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = motionPreference.matches;
		const updateMotionPreference = (event: MediaQueryListEvent) => {
			reducedMotion = event.matches;
		};
		motionPreference.addEventListener('change', updateMotionPreference);
		return () => motionPreference.removeEventListener('change', updateMotionPreference);
	});

	$effect(() => {
		if (mounted && $onFilesChanged >= 0) {
			invalidateAll();
		}
	});
</script>

<div class="dashboard-shell">
	<TopNav isAdmin={data.isAdmin} hasPlus={data.hasPlus} />
	{#if tabTransitionKey}
		{#key tabTransitionKey}
			<div
				class="dashboard-route-content"
				in:fly={{ y: 8, duration: reducedMotion ? 0 : 180, easing: cubicOut }}
				out:fade={{ duration: reducedMotion ? 0 : 90 }}
			>
				{@render children()}
			</div>
		{/key}
	{:else}
		<div class="dashboard-route-content">
			{@render children()}
		</div>
	{/if}
	<footer class="dashboard-footer px-4 pb-24 md:px-6 md:pb-6">
		<div
			class="mx-auto flex max-w-6xl flex-col gap-3 border-t border-border-subtle px-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-0"
		>
			<div
				class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-text-secondary sm:justify-start"
			>
				<span class="inline-flex items-center gap-1.5 font-medium text-text-primary">
					<span class="brand-dot" aria-hidden="true"></span>
					Togetherly
				</span>
				<span class="text-text-muted/50" aria-hidden="true">·</span>
				<span class="text-text-muted">© 2026</span>
				<span class="text-text-muted/50" aria-hidden="true">·</span>
				<a
					href={data.versionUrl}
					target="_blank"
					rel="noopener noreferrer"
					title="Changelog megnyitása"
					class="footer-link text-text-muted transition-colors hover:text-accent"
				>
					v{data.version}
				</a>
				{#if data.hasUpdate}
					<a
						href={data.updateUrl ?? '/changelog'}
						target="_blank"
						rel="noopener noreferrer"
						class="update-pill"
						aria-label="Új frissítés elérhető"
					>
						Frissítés
					</a>
				{/if}
			</div>

			<div
				class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-text-secondary sm:justify-end"
			>
				<span class="made-with hidden items-center gap-1 text-text-muted sm:inline-flex">
					Szeretettel készült
					<Heart class="h-3 w-3 text-accent" aria-hidden="true" />
				</span>
				<span class="hidden text-text-muted/40 sm:inline" aria-hidden="true">·</span>
				<a href="/changelog" class="footer-link transition-colors hover:text-accent"
					>Változásnapló</a
				>
				<a href="/privacy" class="footer-link transition-colors hover:text-accent">Adatvédelem</a>
				<a href="/terms" class="footer-link transition-colors hover:text-accent">Feltételek</a>
			</div>
		</div>
	</footer>
</div>

<BottomTabBar isAdmin={data.isAdmin} />
<UploadDrawer bind:open={uploadDrawerOpen} />
<UploadProgressPill onclick={() => (uploadDrawerOpen = true)} />
<ChristmasIntro />

<style>
	.dashboard-shell {
		min-height: 100vh;
		background: var(--surface-1);
	}

	.dashboard-route-content {
		min-width: 0;
	}

	.dashboard-route-content :global(.page) {
		background: transparent;
		min-height: auto;
	}

	.dashboard-footer {
		margin-top: 1rem;
	}

	.brand-dot {
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 999px;
		background: linear-gradient(135deg, var(--accent), var(--status-idea));
		box-shadow: 0 0 0 3px var(--accent-muted);
		flex-shrink: 0;
	}

	.footer-link {
		text-decoration: none;
	}

	.footer-link:hover {
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.update-pill {
		display: inline-flex;
		align-items: center;
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background: var(--status-planned-muted);
		color: var(--status-planned);
		font-size: 0.65rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		text-decoration: none;
		white-space: nowrap;
	}

	.update-pill:hover {
		filter: brightness(0.98);
		text-decoration: none;
	}

	.made-with :global(svg) {
		transition: transform var(--duration-fast) var(--ease-out-soft);
	}

	.made-with:hover :global(svg) {
		transform: scale(1.2);
	}
</style>
