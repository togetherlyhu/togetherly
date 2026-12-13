<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import {
		LayoutDashboard,
		Users,
		Heart,
		CreditCard,
		Calendar,
		BookOpen,
		Settings,
		ArrowLeft,
		FileText,
		FolderOpen,
		Bell,
		BellRing,
		Gift,
		ScrollText,
		Activity,
		BarChart3,
		Mail,
		Shield,
		PanelLeftClose,
		PanelLeftOpen,
		Sun,
		Moon,
		Search
	} from 'lucide-svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import CommandPalette from '$lib/components/ui/CommandPalette.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import LogoutForm from '$lib/components/navigation/LogoutForm.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { adminNotificationStore } from '$lib/stores/adminNotifications.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import type { Snippet } from 'svelte';

	let { children, data }: { children: Snippet; data: { unreadCount?: number } } = $props();

	onMount(() => {
		consumeToast();
		adminNotificationStore.init();
		if (data.unreadCount !== undefined) {
			adminNotificationStore.unreadCount = data.unreadCount;
		}
	});

	const navSections = $derived([
		{
			title: 'Áttekintés',
			items: [
				{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
				{ href: '/admin/analytics', label: 'Analitika', icon: BarChart3 }
			]
		},
		{
			title: 'Kezelés',
			items: [
				{ href: '/admin/participants', label: 'Felhasználók', icon: Users },
				{ href: '/admin/subscribers', label: 'Előfizetések', icon: CreditCard },
				{ href: '/admin/couples', label: 'Párok', icon: Heart },
				{ href: '/admin/invitations', label: 'Meghívók', icon: Mail },
				{ href: '/admin/dates', label: 'Randik', icon: Calendar },
				{ href: '/admin/memories', label: 'Emlékek', icon: BookOpen },
				{ href: '/admin/files', label: 'Fájlok', icon: FolderOpen }
			]
		},
		{
			title: 'Kommunikáció',
			items: [
				{
					href: '/admin/notifications',
					label: 'Értesítések',
					icon: adminNotificationStore.unreadCount > 0 ? BellRing : Bell,
					badge: adminNotificationStore.unreadCount
				},
				{ href: '/admin/changelog', label: 'Változásnapló', icon: ScrollText },
				{ href: '/admin/christmas', label: 'Karácsony mód', icon: Gift }
			]
		},
		{
			title: 'Adminisztráció',
			items: [
				{ href: '/admin/admin-users', label: 'Admin felhasználók', icon: Shield },
				{ href: '/admin/logs', label: 'Naplók', icon: FileText },
				{ href: '/admin/system-health', label: 'Rendszerállapot', icon: Activity },
				{ href: '/admin/toasts', label: 'Toast tesztelése', icon: Bell },
				{ href: '/admin/settings', label: 'Beállítások', icon: Settings }
			]
		}
	]);

	const navItems = $derived(navSections.flatMap((section) => section.items));

	let sidebarOpen = $state(false);
	let sidebarCollapsed = $state(false);
	let commandPaletteOpen = $state(false);
	let shortcutsOpen = $state(false);
	let gPressed = false;
	let gTimer: ReturnType<typeof setTimeout> | null = null;

	onMount(() => {
		try {
			const saved = localStorage.getItem('admin-sidebar-collapsed');
			if (saved !== null) sidebarCollapsed = saved === 'true';
		} catch {
			// ignore
		}
	});

	$effect(() => {
		try {
			localStorage.setItem('admin-sidebar-collapsed', String(sidebarCollapsed));
		} catch {
			// ignore
		}
	});

	function isTypingTarget(target: EventTarget | null): boolean {
		const el = target as HTMLElement | null;
		if (!el) return false;
		const tag = el.tagName?.toLowerCase();
		return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
	}

	function handleAdminKeydown(event: KeyboardEvent) {
		if (isTypingTarget(event.target)) return;

		if ((event.ctrlKey || event.metaKey) && event.key === '/') {
			event.preventDefault();
			shortcutsOpen = !shortcutsOpen;
			return;
		}

		if (event.key.toLowerCase() === 'g' && !event.ctrlKey && !event.metaKey && !event.altKey) {
			gPressed = true;
			if (gTimer) clearTimeout(gTimer);
			gTimer = setTimeout(() => (gPressed = false), 1200);
			return;
		}

		if (gPressed) {
			gPressed = false;
			if (gTimer) clearTimeout(gTimer);
			const key = event.key.toLowerCase();
			const routes: Record<string, string> = {
				d: '/admin',
				u: '/admin/participants',
				c: '/admin/couples',
				a: '/admin/analytics'
			};
			if (routes[key]) {
				event.preventDefault();
				goto(routes[key]);
			}
		}
	}

	function isActive(href: string, pathname: string): boolean {
		if (href === '/admin') return pathname === '/admin';
		return pathname.startsWith(href);
	}

	const currentLabel = $derived(
		navItems.find((n) => isActive(n.href, $page.url.pathname))?.label ?? 'Admin'
	);
	const sidebarExpanded = $derived(!sidebarCollapsed || sidebarOpen);
</script>

<svelte:window onkeydown={handleAdminKeydown} />

<div class="admin-layout" class:collapsed={sidebarCollapsed}>
	<!-- Mobile header -->
	<header class="admin-mobile-header">
		<a href="/dashboard" class="back-link">
			<ArrowLeft class="h-5 w-5" />
		</a>
		<div class="mobile-brand">
			<Logo size="sm" showText />
			<span class="admin-badge">Admin</span>
		</div>
		<button
			class="hamburger"
			onclick={() => (sidebarOpen = !sidebarOpen)}
			aria-label="Menü megnyitása"
		>
			<span class="hamburger-line" class:open={sidebarOpen}></span>
		</button>
	</header>

	<!-- Sidebar -->
	<aside class="admin-sidebar" class:open={sidebarOpen} class:collapsed={sidebarCollapsed}>
		<div class="sidebar-header">
			<a href="/dashboard" class="back-link dashboard-back-link">
				<ArrowLeft class="h-5 w-5" />
				<span class="dashboard-back-label">Vissza a Dashboardra</span>
			</a>
			{#if !sidebarCollapsed}
				<div class="inline-flex items-center gap-2">
					<Logo size="sm" showText />
					<span class="admin-badge">Admin</span>
				</div>
			{/if}
		</div>
		<nav class="sidebar-nav">
			{#each navSections as section (section.title)}
				{#if sidebarExpanded}
					<div class="nav-section-title">{section.title}</div>
				{/if}
				{#each section.items as item (item.href)}
					<a
						href={item.href}
						class="nav-item"
						class:active={isActive(item.href, $page.url.pathname)}
						title={sidebarExpanded ? undefined : item.label}
						onclick={() => (sidebarOpen = false)}
					>
						<item.icon class="h-4 w-4" />
						{#if sidebarExpanded}
							<span class="nav-label">{item.label}</span>
						{/if}
						{#if item.badge && item.badge > 0}
							<span class="nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>
						{/if}
					</a>
				{/each}
			{/each}
		</nav>
		<div class="sidebar-footer">
			<div class="footer-buttons">
				<LogoutForm
					buttonClass="logout-btn"
					labelClass={sidebarExpanded ? '' : 'sr-only'}
					class="contents"
				/>
				<button
					type="button"
					class="collapse-btn"
					onclick={() => (sidebarCollapsed = !sidebarCollapsed)}
					aria-label={sidebarCollapsed ? 'Oldalsáv kinyitása' : 'Oldalsáv összecsukása'}
					title={sidebarCollapsed ? 'Oldalsáv kinyitása / összecsukása' : undefined}
				>
					{#if sidebarCollapsed}
						<PanelLeftOpen class="h-4 w-4" />
					{:else}
						<PanelLeftClose class="h-4 w-4" />
					{/if}
				</button>
				<button
					type="button"
					class="theme-btn"
					onclick={() => theme.toggle()}
					aria-label={theme.resolved === 'dark'
						? 'Világos téma bekapcsolása'
						: 'Sötét téma bekapcsolása'}
					title={sidebarExpanded
						? undefined
						: theme.resolved === 'dark'
							? 'Világos téma'
							: 'Sötét téma'}
				>
					{#if theme.resolved === 'dark'}
						<Sun class="h-4 w-4" />
					{:else}
						<Moon class="h-4 w-4" />
					{/if}
				</button>
			</div>
			{#if sidebarExpanded}
				<p>Admin panel</p>
			{/if}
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
					onclick={() => (commandPaletteOpen = true)}
					aria-label="Parancspaletta"
				>
					<Search class="h-4 w-4" />
				</button>
			</div>
		</header>
		<main class="admin-main">
			{@render children()}
		</main>
	</div>
</div>

<CommandPalette bind:open={commandPaletteOpen} />

<Dialog open={shortcutsOpen} title="Billentyűparancsok" onClose={() => (shortcutsOpen = false)}>
	<div class="space-y-2 text-sm">
		<div class="flex justify-between"><span>Parancspaletta</span><kbd>Ctrl/Cmd + K</kbd></div>
		<div class="flex justify-between"><span>Billentyűparancsok</span><kbd>Ctrl/Cmd + /</kbd></div>
		<div class="flex justify-between"><span>Kezelőpult</span><kbd>G then D</kbd></div>
		<div class="flex justify-between"><span>Felhasználók</span><kbd>G then U</kbd></div>
		<div class="flex justify-between"><span>Párok</span><kbd>G then C</kbd></div>
		<div class="flex justify-between"><span>Analitika</span><kbd>G then A</kbd></div>
		<div class="flex justify-between"><span>Bezárás</span><kbd>Esc</kbd></div>
	</div>
</Dialog>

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
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior-x: none;
		overscroll-behavior-y: contain;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: thin;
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
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		margin-bottom: 1rem;
	}

	.mobile-brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.admin-badge {
		display: inline-block;
		flex-shrink: 0;
		white-space: nowrap;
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

	.dashboard-back-link {
		gap: 0.5rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--border-subtle);
		border-radius: 10px;
		background: var(--surface-2);
		font-size: 0.85rem;
		font-weight: 500;
	}

	.dashboard-back-link:hover {
		background: var(--surface-1);
	}

	.sidebar-nav {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		margin-bottom: 1rem;
	}

	.nav-section-title {
		margin-top: 0.75rem;
		margin-bottom: 0.25rem;
		padding: 0 0.875rem;
		font-size: 0.65rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--text-muted);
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

	.footer-buttons :global(form) {
		flex: 1;
	}

	.footer-buttons :global(.logout-btn) {
		width: 100%;
	}

	.admin-layout :global(.logout-btn) {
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

	.admin-layout :global(.logout-btn:hover) {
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
		transition: margin-left 0.25s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.admin-layout.collapsed .admin-main-wrap {
		margin-left: 72px;
	}

	.admin-layout.collapsed .admin-sidebar {
		width: 72px;
		padding: 1.5rem 0.5rem;
	}

	.admin-layout.collapsed .dashboard-back-link {
		padding: 0.625rem;
	}

	.admin-layout.collapsed .dashboard-back-label {
		display: none;
	}

	.admin-layout.collapsed .footer-buttons {
		flex-direction: column;
		align-items: stretch;
		gap: 0.5rem;
	}

	.admin-layout.collapsed :global(.logout-btn),
	.admin-layout.collapsed .theme-btn,
	.admin-layout.collapsed .collapse-btn {
		width: 100%;
		justify-content: center;
		padding: 0.625rem;
	}

	@media (max-width: 768px) {
		.admin-sidebar,
		.admin-sidebar.collapsed {
			width: 100vw;
			max-width: 100%;
		}

		.admin-sidebar .sidebar-header > .inline-flex,
		.admin-sidebar .collapse-btn {
			display: none;
		}

		.admin-sidebar .dashboard-back-link {
			padding: 0.5rem;
			border: 0;
			background: transparent;
		}

		.admin-sidebar .dashboard-back-label {
			display: none;
		}

		.admin-sidebar.collapsed .nav-item {
			justify-content: flex-start;
			padding: 0.625rem 0.875rem;
		}

		.admin-sidebar.collapsed .nav-badge {
			position: static;
			margin-left: auto;
		}

		.admin-layout.collapsed .footer-buttons {
			flex-direction: row;
			align-items: stretch;
		}
	}

	.collapse-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.625rem;
		border: 1px solid var(--border-subtle);
		border-radius: 10px;
		background: none;
		color: var(--text-secondary);
		cursor: pointer;
		transition: all 0.2s;
		margin-left: 0;
		align-self: center;
	}

	.collapse-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	.collapse-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	.nav-label {
		flex: 1;
	}

	.admin-sidebar.collapsed .nav-item {
		justify-content: center;
		padding: 0.625rem;
	}

	.admin-sidebar.collapsed .nav-badge {
		position: absolute;
		top: 0.25rem;
		right: 0.25rem;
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
