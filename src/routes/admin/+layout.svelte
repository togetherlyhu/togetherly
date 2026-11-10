<script lang="ts">
	import { page } from '$app/stores';
	import {
		LayoutDashboard,
		Users,
		Heart,
		Calendar,
		BookOpen,
		Settings,
		ArrowLeft,
		FileText,
		FolderOpen,
		Bell,
		BellRing,
		ScrollText,
		LogOut,
		Sun,
		Moon,
		Monitor,
		Search
	} from 'lucide-svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { adminNotificationStore } from '$lib/stores/adminNotifications.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils/cn';

	let { children, data }: { children: Snippet; data: { unreadCount?: number } } = $props();

	onMount(() => {
		consumeToast();
		adminNotificationStore.init();
		if (data.unreadCount !== undefined) {
			adminNotificationStore.unreadCount = data.unreadCount;
		}
	});

	const navItems = $derived([
		{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
		{ href: '/admin/couples', label: 'Párok', icon: Heart },
		{ href: '/admin/participants', label: 'Felhasználók', icon: Users },
		{ href: '/admin/dates', label: 'Randik', icon: Calendar },
		{ href: '/admin/memories', label: 'Emlékek', icon: BookOpen },
		{ href: '/admin/files', label: 'Fájlok', icon: FolderOpen },
		{ href: '/admin/logs', label: 'Naplók', icon: FileText },
		{ href: '/admin/changelog', label: 'Változásnapló', icon: ScrollText },
		{
			href: '/admin/notifications',
			label: 'Értesítések',
			icon: adminNotificationStore.unreadCount > 0 ? BellRing : Bell,
			badge: adminNotificationStore.unreadCount
		},
		{ href: '/admin/settings', label: 'Beállítások', icon: Settings }
	]);

	let sidebarOpen = $state(false);

	function isActive(href: string, pathname: string): boolean {
		if (href === '/admin') return pathname === '/admin';
		return pathname.startsWith(href);
	}

	const currentLabel = $derived(
		navItems.find((n) => isActive(n.href, $page.url.pathname))?.label ?? 'Admin'
	);
</script>

<div class="admin-layout">
	<!-- Mobile header -->
	<header class="admin-mobile-header">
		<a href="/dashboard" class="back-link">
			<ArrowLeft class="h-5 w-5" />
		</a>
		<Logo size="sm" showText />
		<span class="admin-badge">Admin</span>
		<button
			class="hamburger"
			onclick={() => (sidebarOpen = !sidebarOpen)}
			aria-label="Menü megnyitása"
		>
			<span class="hamburger-line" class:open={sidebarOpen}></span>
		</button>
	</header>

	<!-- Sidebar -->
	<aside class="admin-sidebar" class:open={sidebarOpen}>
		<div class="sidebar-header">
			<a href="/dashboard" class="back-link">
				<ArrowLeft class="h-5 w-5" />
			</a>
			<div class="inline-flex items-center gap-2">
				<Logo size="sm" showText />
				<span class="admin-badge">Admin</span>
			</div>
		</div>
		<nav class="sidebar-nav">
			{#each navItems as item (item.href)}
				<a
					href={item.href}
					class="nav-item"
					class:active={isActive(item.href, $page.url.pathname)}
					onclick={() => (sidebarOpen = false)}
				>
					<item.icon class="h-4 w-4" />
					{item.label}
					{#if item.badge && item.badge > 0}
						<span class="nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>
					{/if}
				</a>
			{/each}
		</nav>
		<div class="sidebar-footer">
			<div class="footer-buttons">
				<form method="POST" action="/auth/logout" use:enhance>
					<button type="submit" class="logout-btn">
						<LogOut class="h-4 w-4" />
						Kijelentkezés
					</button>
				</form>
				<button type="button" class="theme-btn" onclick={() => theme.cycle()} aria-label="Téma váltás">
					{#if theme.resolved === 'dark'}
						<Moon class="h-4 w-4" />
					{:else if theme.mode === 'system'}
						<Monitor class="h-4 w-4" />
					{:else}
						<Sun class="h-4 w-4" />
					{/if}
				</button>
			</div>
			<p>Admin panel</p>
		</div>
	</aside>

	<!-- Overlay for mobile -->
	{#if sidebarOpen}
		<button class="sidebar-overlay" onclick={() => (sidebarOpen = false)} aria-label="Menü bezárása"
		></button>
	{/if}

	<!-- Main content -->
	<div class="admin-main-wrap">
		<header class="admin-topbar">
			<div class="admin-topbar-left">
				<h1 class="admin-page-title">{currentLabel}</h1>
			</div>
			<div class="admin-topbar-right">
				<button
					type="button"
					class="admin-topbar-btn"
					onclick={() => theme.cycle()}
					aria-label="Téma váltás"
				>
					{#if theme.resolved === 'dark'}
						<Moon class="h-4 w-4" />
					{:else if theme.mode === 'system'}
						<Monitor class="h-4 w-4" />
					{:else}
						<Sun class="h-4 w-4" />
					{/if}
				</button>
			</div>
		</header>
		<main class="admin-main">
			{@render children()}
		</main>
	</div>
</div>

<style>
	.admin-layout {
		display: flex;
		min-height: 100vh;
		background: var(--page-gradient);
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
		background: var(--surface-1);
		backdrop-filter: blur(12px);
		border-bottom: 1px solid var(--border-subtle);
	}

	@media (max-width: 768px) {
		.admin-mobile-header {
			display: flex;
		}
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
		background: var(--text-primary);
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
		background: var(--text-primary);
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
		background: var(--surface-1);
		backdrop-filter: blur(16px);
		border-right: 1px solid var(--border-subtle);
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
		color: var(--text-secondary);
		text-decoration: none;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--text-primary);
	}

	.sidebar-nav {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.nav-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.625rem 0.875rem;
		border-radius: 10px;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text-secondary);
		text-decoration: none;
		transition: all 0.2s;
	}

	.nav-item:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	.nav-item.active {
		background: linear-gradient(135deg, var(--color-blush-500), var(--color-rosegold-500));
		color: white;
		box-shadow: var(--shadow-glow);
	}

	.nav-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		margin-left: auto;
		border-radius: 9px;
		background: var(--color-status-cancelled);
		color: white;
		font-size: 0.65rem;
		font-weight: 700;
		line-height: 1;
	}

	.sidebar-footer {
		margin-top: auto;
		padding-top: 1.5rem;
		border-top: 1px solid var(--border-subtle);
		text-align: center;
		font-size: 0.7rem;
		color: var(--text-muted);
		line-height: 1.5;
	}

	.footer-buttons {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		align-items: stretch;
	}

	.footer-buttons form {
		flex: 1;
	}

	.footer-buttons .logout-btn {
		width: 100%;
	}

	.logout-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.625rem 0.875rem;
		border: none;
		border-radius: 10px;
		background: none;
		color: var(--text-secondary);
		font-size: 0.9rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.logout-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	.theme-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0 0.625rem;
		border: 1px solid var(--border-subtle);
		border-radius: 10px;
		background: none;
		color: var(--text-secondary);
		cursor: pointer;
		transition: all 0.2s;
		flex-shrink: 0;
	}

	.theme-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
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

	/* ── Main content wrap ─────────────────────────────────── */
	.admin-main-wrap {
		flex: 1;
		margin-left: 260px;
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	@media (max-width: 768px) {
		.admin-main-wrap {
			margin-left: 0;
		}
	}

	/* ── Top bar ───────────────────────────────────────────── */
	.admin-topbar {
		position: sticky;
		top: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1rem 2rem;
		background: var(--surface-1);
		backdrop-filter: blur(12px);
		border-bottom: 1px solid var(--border-subtle);
	}

	@media (max-width: 768px) {
		.admin-topbar {
			display: none;
		}
	}

	.admin-page-title {
		font-family: var(--font-serif);
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0;
	}

	.admin-topbar-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		border-radius: 10px;
		border: 1px solid var(--border-subtle);
		background: none;
		color: var(--text-secondary);
		cursor: pointer;
		transition: all 0.2s;
	}

	.admin-topbar-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	/* ── Main content ──────────────────────────────────────── */
	.admin-main {
		flex: 1;
		padding: 2rem;
		max-width: 100%;
		overflow-x: hidden;
	}

	@media (max-width: 768px) {
		.admin-main {
			padding: 5rem 1rem 2rem;
		}
	}
</style>