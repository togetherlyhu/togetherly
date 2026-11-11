<script lang="ts">
	import { Moon, Sun } from 'lucide-svelte';
	import { fly, scale } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { theme } from '$lib/stores/theme.svelte';

	interface Props {
		isAuthenticated: boolean;
		accountHref: string;
	}

	let { isAuthenticated, accountHref }: Props = $props();
	let menuOpen = $state(false);

	const links = [
		{ href: '#how-it-works', label: 'Hogyan működik?' },
		{ href: '#features', label: 'Funkciók' },
		{ href: '#pricing', label: 'Árak' },
		{ href: '#updates', label: 'Frissítések' }
	];
</script>

<header class="landing-header sticky top-0 z-50 px-4 pt-3 sm:px-6 sm:pt-4">
	<div
		class="landing-navbar mx-auto flex min-h-16 max-w-6xl items-center gap-3 rounded-2xl border border-border-subtle bg-surface-1/90 px-4 shadow-soft backdrop-blur-xl sm:px-5"
	>
		<a
			href="/"
			class="landing-brand flex h-10 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
		>
			<Logo size="sm" showText />
		</a>

		<nav class="ml-auto hidden items-center gap-1 lg:flex" aria-label="Fő navigáció">
			{#each links as link (link.href)}
				<a
					href={link.href}
					class="rounded-xl px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
				>
					{link.label}
				</a>
			{/each}
		</nav>

		<div class="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 lg:ml-0">
			<button
				type="button"
				class="inline-flex h-10 w-10 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
				onclick={() => theme.toggle()}
				aria-label={theme.resolved === 'dark'
					? 'Világos téma bekapcsolása'
					: 'Sötét téma bekapcsolása'}
			>
				{#if theme.resolved === 'dark'}
					<Sun class="h-4 w-4" />
				{:else}
					<Moon class="h-4 w-4" />
				{/if}
			</button>
			<a
				href={accountHref}
				class="landing-account-button inline-flex whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] sm:px-4 sm:py-2.5 sm:text-sm"
			>
				{isAuthenticated ? 'Dashboard' : 'Bejelentkezés'}
			</a>
			<button
				type="button"
				class="inline-flex h-10 w-10 items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary lg:hidden"
				onclick={() => (menuOpen = !menuOpen)}
				aria-label={menuOpen ? 'Menü bezárása' : 'Menü megnyitása'}
				aria-expanded={menuOpen}
			>
				<span class="hamburger-icon" class:open={menuOpen} aria-hidden="true">
					<span class="hamburger-line hamburger-line-top"></span>
					<span class="hamburger-line hamburger-line-middle"></span>
					<span class="hamburger-line hamburger-line-bottom"></span>
				</span>
			</button>
		</div>
	</div>

	{#if menuOpen}
		<nav
			class="landing-mobile-menu absolute inset-x-4 top-[calc(100%+0.5rem)] mx-auto flex max-w-6xl flex-col items-center gap-1 rounded-2xl border border-border-subtle bg-surface-1 p-3 text-center shadow-card sm:inset-x-6 lg:hidden"
			aria-label="Fő navigáció mobilon"
			transition:fly={{ y: -8, duration: 180, easing: cubicOut }}
		>
			{#each links as link, index (link.href)}
				<a
					href={link.href}
					class="w-full rounded-xl px-3 py-3 text-center text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
					onclick={() => (menuOpen = false)}
					in:fly={{ y: -5, duration: 160, delay: index * 35, easing: cubicOut }}
				>
					{link.label}
				</a>
			{/each}
		</nav>
	{/if}
</header>

<style>
	.landing-brand :global(> span) {
		height: 100%;
	}

	.landing-brand :global(img) {
		display: block;
	}

	.landing-brand :global(span span) {
		line-height: 1;
	}

	.landing-account-button {
		background-color: var(--accent);
	}

	.landing-account-button:hover {
		background-color: var(--accent-hover);
	}

	.hamburger-icon {
		position: relative;
		display: flex;
		width: 1.25rem;
		height: 1.25rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}

	.hamburger-line {
		position: absolute;
		width: 1.125rem;
		height: 1.5px;
		border-radius: 999px;
		background: currentColor;
		transition:
			transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 140ms ease,
			width 220ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.hamburger-line-top {
		transform: translateY(-0.3125rem);
	}

	.hamburger-line-bottom {
		transform: translateY(0.3125rem);
	}

	.hamburger-icon.open .hamburger-line-top {
		transform: rotate(45deg);
	}

	.hamburger-icon.open .hamburger-line-middle {
		width: 0;
		opacity: 0;
	}

	.hamburger-icon.open .hamburger-line-bottom {
		transform: rotate(-45deg);
	}

	.landing-header {
		position: sticky;
	}

	.landing-navbar {
		position: relative;
		z-index: 1;
	}

	.landing-mobile-menu {
		z-index: 2;
	}

	@media (min-width: 1024px) {
		.landing-header {
			position: sticky;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.landing-mobile-menu {
			transition: none;
		}
	}

	.landing-header {
		margin-bottom: -5rem;
	}

	@media (min-width: 640px) {
		.landing-header {
			margin-bottom: -6rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hamburger-line {
			transition: none;
		}
	}
</style>
