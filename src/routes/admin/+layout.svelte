<script lang="ts">
	import { page } from '$app/stores';
	import { LayoutDashboard, Users, Heart, Calendar, BookOpen, Settings, ArrowLeft } from 'lucide-svelte';
	import { consumeToast } from '$lib/utils/toast';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	$effect(() => {
		$page.url.pathname;
		consumeToast();
	});

	const navItems = [
		{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
		{ href: '/admin/couples', label: 'Párok', icon: Heart },
		{ href: '/admin/participants', label: 'Felhasználók', icon: Users },
		{ href: '/admin/dates', label: 'Randik', icon: Calendar },
		{ href: '/admin/memories', label: 'Emlékek', icon: BookOpen },
		{ href: '/admin/settings', label: 'Beállítások', icon: Settings }
	];

	let sidebarOpen = $state(false);

	function isActive(href: string, pathname: string): boolean {
		if (href === '/admin') return pathname === '/admin';
		return pathname.startsWith(href);
	}
</script>

<div class="admin-layout">
	<!-- Mobile header -->
	<header class="admin-mobile-header">
		<a href="/dashboard" class="back-link">
			<ArrowLeft class="h-5 w-5" />
		</a>
		<h1 class="admin-logo">Togetherly <span class="admin-badge">Admin</span></h1>
		<button class="hamburger" onclick={() => (sidebarOpen = !sidebarOpen)}>
			<span class="hamburger-line" class:open={sidebarOpen}></span>
		</button>
	</header>

	<!-- Sidebar -->
	<aside class="admin-sidebar" class:open={sidebarOpen}>
		<div class="sidebar-header">
			<a href="/dashboard" class="back-link">
				<ArrowLeft class="h-5 w-5" />
			</a>
			<h1 class="sidebar-logo">Togetherly <span class="admin-badge">Admin</span></h1>
		</div>
		<nav class="sidebar-nav">
			{#each navItems as item}
				<a
					href={item.href}
					class="nav-item"
					class:active={isActive(item.href, $page.url.pathname)}
					onclick={() => (sidebarOpen = false)}
				>
					<item.icon class="h-4 w-4" />
					{item.label}
				</a>
			{/each}
		</nav>
		<div class="sidebar-footer">
			<p>Admin panel</p>
			<p>v0.0.1</p>
		</div>
	</aside>

	<!-- Overlay for mobile -->
	{#if sidebarOpen}
		<button class="sidebar-overlay" onclick={() => (sidebarOpen = false)}></button>
	{/if}

	<!-- Main content -->
	<main class="admin-main">
		{@render children()}
	</main>
</div>

<style>
	.admin-layout {
		display: flex;
		min-height: 100vh;
		background: var(--color-blush-50);
	}

	/* ── Mobile header ─────────────────────────────────────── */
	.admin-mobile-header {
		display: none;
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 50;
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem 1rem;
		background: rgba(255, 247, 250, 0.9);
		backdrop-filter: blur(12px);
		border-bottom: 1px solid var(--color-blush-100);
	}

	@media (max-width: 768px) {
		.admin-mobile-header {
			display: flex;
		}
	}

	.admin-logo {
		font-family: var(--font-serif);
		font-size: 1.25rem;
		color: var(--color-ink-900);
		margin: 0;
	}

	.hamburger {
		background: none;
		border: none;
		cursor: pointer;
		padding: 0.5rem;
	}

	.hamburger-line {
		display: block;
		width: 20px;
		height: 2px;
		background: var(--color-ink-900);
		position: relative;
		transition: background 0.2s;
	}

	.hamburger-line::before,
	.hamburger-line::after {
		content: '';
		position: absolute;
		left: 0;
		width: 100%;
		height: 2px;
		background: var(--color-ink-900);
		transition: transform 0.2s;
	}

	.hamburger-line::before {
		top: -6px;
	}

	.hamburger-line::after {
		top: 6px;
	}

	.hamburger-line.open {
		background: transparent;
	}

	.hamburger-line.open::before {
		transform: rotate(45deg) translate(4px, 4px);
	}

	.hamburger-line.open::after {
		transform: rotate(-45deg) translate(4px, -4px);
	}

	/* ── Sidebar ───────────────────────────────────────────── */
	.admin-sidebar {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		width: 260px;
		background: rgba(255, 255, 255, 0.85);
		backdrop-filter: blur(16px);
		border-right: 1px solid var(--color-blush-100);
		z-index: 40;
		display: flex;
		flex-direction: column;
		padding: 1.5rem 1rem;
		transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (max-width: 768px) {
		.admin-sidebar {
			transform: translateX(-100%);
		}
		.admin-sidebar.open {
			transform: translateX(0);
		}
	}

	.sidebar-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 2rem;
	}

	.sidebar-logo {
		font-family: var(--font-serif);
		font-size: 1.35rem;
		color: var(--color-ink-900);
		margin: 0;
	}

	.admin-badge {
		display: inline-block;
		font-family: var(--font-sans);
		font-size: 0.65rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
		padding: 0.15rem 0.5rem;
		border-radius: 6px;
		vertical-align: middle;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		color: var(--color-ink-600);
		text-decoration: none;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--color-ink-900);
	}

	.sidebar-nav {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.sidebar-footer {
		margin-top: auto;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-blush-100);
		text-align: center;
		font-size: 0.7rem;
		color: var(--color-ink-400);
		line-height: 1.5;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.625rem 0.875rem;
		border-radius: 10px;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--color-ink-600);
		text-decoration: none;
		transition: all 0.2s;
	}

	.nav-item:hover {
		background: var(--color-blush-100);
		color: var(--color-ink-900);
	}

	.nav-item.active {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
		box-shadow: var(--shadow-glow);
	}

	/* ── Overlay ───────────────────────────────────────────── */
	.sidebar-overlay {
		display: none;
		position: fixed;
		inset: 0;
		z-index: 35;
		background: rgba(43, 34, 48, 0.3);
		backdrop-filter: blur(4px);
		border: none;
		cursor: pointer;
	}

	@media (max-width: 768px) {
		.sidebar-overlay {
			display: block;
		}
	}

	/* ── Main content ──────────────────────────────────────── */
	.admin-main {
		flex: 1;
		margin-left: 260px;
		padding: 2rem;
		max-width: 100%;
		overflow-x: hidden;
	}

	@media (max-width: 768px) {
		.admin-main {
			margin-left: 0;
			padding: 5rem 1rem 2rem;
		}
	}
</style>
