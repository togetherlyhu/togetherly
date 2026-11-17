<script lang="ts">
	import { onMount } from 'svelte';
	import { motionPreference } from '$lib/stores/motionPreference.svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { Heart } from 'lucide-svelte';
	import packageJson from '../../../../package.json';

	let version = $state(packageJson.version);
	let versionUrl = $state('/changelog');
	let hasUpdate = $state(false);
	let updateUrl = $state('https://togetherly.hu/changelog');

	function compareVersions(a: string, b: string): number {
		const pa = a.split('.').map((n) => Number(n) || 0);
		const pb = b.split('.').map((n) => Number(n) || 0);
		const len = Math.max(pa.length, pb.length);
		for (let i = 0; i < len; i++) {
			const x = pa[i] ?? 0;
			const y = pb[i] ?? 0;
			if (x > y) return 1;
			if (x < y) return -1;
		}
		return 0;
	}

	onMount(async () => {
		// Resolve the changelog entry for the current version.
		try {
			const res = await fetch('/api/changelog?limit=20');
			if (res.ok) {
				const data = await res.json();
				const entry = (data.entries ?? []).find(
					(e: { version?: string; id?: string }) => e.version === version
				);
				if (entry?.id) versionUrl = `/changelog/${entry.id}`;
			}
		} catch {
			// ignore
		}

		// Check the official API for a newer version.
		try {
			const controller = new AbortController();
			const timeout = setTimeout(() => controller.abort(), 2000);
			const res = await fetch('https://togetherly.hu/api/version', { signal: controller.signal });
			clearTimeout(timeout);
			if (res.ok) {
				const remote = (await res.json()) as {
					latest?: { version?: string; url?: string } | null;
				};
				const remoteVersion = remote?.latest?.version;
				if (remoteVersion && compareVersions(remoteVersion, version) > 0) {
					hasUpdate = true;
					updateUrl = remote.latest?.url
						? remote.latest.url.startsWith('http')
							? remote.latest.url
							: `https://togetherly.hu${remote.latest.url}`
						: 'https://togetherly.hu/changelog';
				}
			}
		} catch {
			// ignore
		}
	});

	interface FooterLink {
		href: string;
		label: string;
		external?: boolean;
	}

	interface FooterGroup {
		title: string;
		links: FooterLink[];
	}

	const navGroups: FooterGroup[] = [
		{
			title: 'Felfedezés',
			links: [
				{ href: '/', label: 'Főoldal' },
				{ href: '/#how-it-works', label: 'Hogyan működik?' },
				{ href: '/#features', label: 'Funkciók' },
				{ href: '/#pricing', label: 'Árazás' },
				{ href: '/changelog', label: 'Változásnapló' }
			]
		},
		{
			title: 'Súgó és információk',
			links: [
				{ href: 'https://docs.togetherly.hu', label: 'Útmutató', external: true },
				{ href: '/#updates', label: 'Frissítések' },
				{ href: 'mailto:hello@togetherly.hu', label: 'Kapcsolat' }
			]
		},
	];

	let footerEl = $state<HTMLElement | undefined>(undefined);
	let entered = $state(false);

	onMount(() => {
		if (!footerEl) return;
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced || motionPreference.reduced) {
			entered = true;
			return;
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					entered = true;
					observer.disconnect();
				}
			},
			{ threshold: 0.12 }
		);
		observer.observe(footerEl);
		return () => observer.disconnect();
	});
</script>

<footer
	bind:this={footerEl}
	class="site-footer relative"
	class:footer-entered={entered}
>
	<div class="relative mx-auto max-w-6xl px-6 py-10 sm:py-12 text-center sm:text-left">
		<div class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
			<!-- Brand -->
			<div class="brand-col">
				<a
					href="/"
					class="brand-link inline-flex items-center gap-2"
					aria-label="Togetherly főoldal"
				>
					<Logo size="md" showText />
				</a>
				<p class="tagline mt-3 text-sm leading-relaxed text-text-secondary">
					Apró pillanatokból lesznek a legszebb emlékek.
				</p>
				<span
					class="brand-heart mt-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-muted text-accent"
					aria-hidden="true"
				>
					<Heart class="h-4 w-4" />
				</span>
			</div>

			<!-- Navigation groups -->
			{#each navGroups as group (group.title)}
				<nav class="nav-group" aria-labelledby={`footer-${group.title}`}>
					<h3
						id={`footer-${group.title}`}
						class="footer-heading mb-3 text-xs font-semibold tracking-wide text-text-muted uppercase"
					>
						{group.title}
					</h3>
					<ul class="space-y-2">
						{#each group.links as link (link.href + link.label)}
							<li>
								<a
									href={link.href}
									class="footer-link inline-flex items-center gap-1 text-sm text-text-secondary transition-colors hover:text-accent focus-visible:text-accent"
									target={link.external ? '_blank' : undefined}
									rel={link.external ? 'noopener noreferrer' : undefined}
								>
									{link.label}
									{#if link.external}
										<span class="text-xs text-text-muted" aria-hidden="true">↗</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</nav>
			{/each}
		</div>

		<!-- Bottom bar -->
		<div class="bottom-bar mt-8 border-t border-border-subtle pt-6">
			<div class="grid gap-3 sm:grid-cols-3 sm:items-center text-center sm:text-left">
				<p class="text-sm text-text-muted sm:justify-self-start">
				© 2026 Togetherly ·
				<a
					href={versionUrl}
					target="_blank"
					rel="noopener noreferrer"
					title="Changelog megnyitása"
					class="transition-colors hover:text-accent hover:underline"
				>
					v{version}
				</a>
				{#if hasUpdate}
					<a
						href={updateUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="ml-1 font-medium text-accent hover:underline"
					>
						• Új frissítés elérhető
					</a>
				{/if}
			</p>
				<p
					class="made-with inline-flex items-center justify-center gap-1.5 text-sm text-text-secondary sm:justify-self-center"
				>
					Szeretettel készült
					<Heart class="heart-icon h-4 w-4 text-accent" aria-hidden="true" />
				</p>
				<nav
					class="legal-links flex flex-wrap items-center justify-center gap-2 text-sm text-text-secondary sm:justify-self-end sm:justify-end"
					aria-label="Jogi linkek"
				>
					<a
						href="/terms"
						class="footer-link transition-colors hover:text-accent focus-visible:text-accent"
						>Felhasználási feltételek</a
					>
					<span class="text-text-muted/50" aria-hidden="true">·</span>
					<a
						href="/privacy"
						class="footer-link transition-colors hover:text-accent focus-visible:text-accent"
						>Adatvédelem</a
					>
				</nav>
			</div>
		</div>
	</div>
</footer>

<style>
	.site-footer {
		position: relative;
		background: transparent;
	}

	.brand-heart {
		transition: transform var(--duration-base) var(--ease-out-soft);
		animation: heart-pulse 2.6s ease-in-out infinite;
	}

	.brand-heart:hover {
		transform: scale(1.08);
	}

	@keyframes heart-pulse {
		0%,
		100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.06);
		}
	}

	.footer-link {
		position: relative;
		text-decoration: none;
	}

	.footer-link::after {
		content: '';
		position: absolute;
		left: 0;
		bottom: -0.15rem;
		width: 0;
		height: 1.5px;
		background: var(--accent);
		border-radius: 999px;
		transition: width var(--duration-base) var(--ease-out-soft);
	}

	.footer-link:hover::after,
	.footer-link:focus-visible::after {
		width: 100%;
	}

	.made-with :global(.heart-icon) {
		transition: transform var(--duration-fast) var(--ease-out-soft);
	}

	.made-with:hover :global(.heart-icon) {
		transform: scale(1.25);
		animation: heart-beat 0.6s var(--ease-out-soft);
	}

	@keyframes heart-beat {
		0% {
			transform: scale(1);
		}
		30% {
			transform: scale(1.35);
		}
		60% {
			transform: scale(1.1);
		}
		100% {
			transform: scale(1.25);
		}
	}

	.site-footer.footer-entered {
		animation: footer-enter 0.7s var(--ease-out-soft) both;
	}

	@keyframes footer-enter {
		from {
			opacity: 0.9;
			transform: translateY(14px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.brand-heart {
			animation: none;
		}

		.site-footer.footer-entered {
			animation: none;
		}
	}
</style>
