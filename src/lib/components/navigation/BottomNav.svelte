<script lang="ts">
	import { enhance } from '$app/forms';
	import {
		Home,
		Calendar,
		Shield,
		LogOut,
		ScrollText,
		Settings,
		Image as ImageIcon,
		Menu,
		X
	} from 'lucide-svelte';
	import { theme } from '$lib/stores/theme.svelte';

	interface Props {
		activeTab?: string;
		isAdmin?: boolean;
	}

	let { activeTab = '', isAdmin = false }: Props = $props();
	let menuOpen = $state(false);

	const navItems = $derived([
		{ href: '/dashboard', icon: Home, label: 'Kezdőlap', tab: 'home' },
		{ href: '/dashboard/calendar', icon: Calendar, label: 'Naptár', tab: 'calendar' },
		{ href: '/dashboard/gallery', icon: ImageIcon, label: 'Galéria', tab: 'gallery' },
		{ href: '/dashboard/settings', icon: Settings, label: 'Beállítások', tab: 'settings' },
		{ href: '/changelog', icon: ScrollText, label: 'Frissítések', tab: 'changelog' },
		...(isAdmin ? [{ href: '/admin', icon: Shield, label: 'Admin', tab: 'admin' }] : [])
	]);

	function close() {
		menuOpen = false;
	}
</script>

<nav class="bottom-nav-desktop">
	{#each navItems as item}
		<a href={item.href} class="bottom-nav-item" class:active={activeTab === item.tab}>
			<item.icon class="h-5 w-5" />
			<span>{item.label}</span>
		</a>
	{/each}
	<form method="POST" action="/auth/logout" use:enhance>
		<button type="submit" class="bottom-nav-item logout-btn">
			<LogOut class="h-5 w-5" />
			<span>Kijelentkezés</span>
		</button>
	</form>
</nav>

<button type="button" class="mobile-fab" onclick={() => (menuOpen = !menuOpen)} aria-label="Menü">
	{#if menuOpen}
		<X class="h-6 w-6" />
	{:else}
		<Menu class="h-6 w-6" />
	{/if}
</button>

{#if menuOpen}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="menu-backdrop"
		onclick={close}
		role="button"
		tabindex="0"
		aria-label="Menü bezárása"
		onkeydown={(e) => e.key === 'Escape' && close()}
	>
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			class="menu-sheet"
			onclick={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			aria-label="Navigációs menü"
			tabindex="-1"
		>
			<div class="menu-handle"></div>
			{#each navItems as item}
				<a href={item.href} class="menu-item" class:active={activeTab === item.tab} onclick={close}>
					<item.icon class="h-5 w-5" />
					<span>{item.label}</span>
				</a>
			{/each}
			<div class="menu-divider"></div>
			<div class="menu-row">
				<button
					type="button"
					class="menu-item theme-btn"
					onclick={() => {
						theme.cycle();
						close();
					}}
				>
					{#if theme.resolved === 'dark'}
						<svg
							class="h-5 w-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
						</svg>
					{:else}
						<svg
							class="h-5 w-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<circle cx="12" cy="12" r="5" />
							<line x1="12" y1="1" x2="12" y2="3" />
							<line x1="12" y1="21" x2="12" y2="23" />
							<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
							<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
							<line x1="1" y1="12" x2="3" y2="12" />
							<line x1="21" y1="12" x2="23" y2="12" />
							<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
							<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
						</svg>
					{/if}
					<span>Téma</span>
				</button>
				<form method="POST" action="/auth/logout" use:enhance class="menu-form">
					<button type="submit" class="menu-item logout-item" onclick={close}>
						<LogOut class="h-5 w-5" />
						<span>Kijelentkezés</span>
					</button>
				</form>
			</div>
		</div>
	</div>
{/if}

<button
	type="button"
	class="theme-toggle-desktop"
	onclick={() => theme.cycle()}
	aria-label="Téma váltás"
>
	{#if theme.resolved === 'dark'}
		<svg
			class="h-5 w-5"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
		</svg>
	{:else}
		<svg
			class="h-5 w-5"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="12" cy="12" r="5" />
			<line x1="12" y1="1" x2="12" y2="3" />
			<line x1="12" y1="21" x2="12" y2="23" />
			<line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
			<line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
			<line x1="1" y1="12" x2="3" y2="12" />
			<line x1="21" y1="12" x2="23" y2="12" />
			<line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
			<line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
		</svg>
	{/if}
</button>

<style>
	/* ── Desktop nav ─────────────────────────────────── */
	.bottom-nav-desktop {
		display: none;
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		justify-content: center;
		gap: 0.25rem;
		background: var(--surface);
		backdrop-filter: blur(16px);
		border-top: 1px solid var(--border);
		padding: 0.5rem 1rem;
		z-index: 50;
	}

	.bottom-nav-desktop .bottom-nav-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		padding: 0.5rem 1rem;
		border-radius: 0.75rem;
		text-decoration: none;
		color: var(--text-muted);
		font-size: 0.7rem;
		font-weight: 500;
		transition: all 0.2s;
	}

	.bottom-nav-desktop .bottom-nav-item:hover {
		color: var(--accent);
		background: rgba(232, 135, 158, 0.08);
	}

	.bottom-nav-desktop .bottom-nav-item.active {
		color: var(--accent);
		background: rgba(232, 135, 158, 0.1);
		font-weight: 700;
	}

	.logout-btn {
		background: none;
		border: none;
		cursor: pointer;
		font: inherit;
	}

	/* ── Mobile FAB ─────────────────────────────────── */
	.mobile-fab {
		display: flex;
		align-items: center;
		justify-content: center;
		position: fixed;
		bottom: 1rem;
		right: 1rem;
		z-index: 60;
		width: 3.25rem;
		height: 3.25rem;
		border-radius: 50%;
		border: none;
		background: var(--accent);
		color: white;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
		cursor: pointer;
		transition: transform 0.2s;
	}

	.mobile-fab:active {
		transform: scale(0.92);
	}

	/* ── Bottom sheet ───────────────────────────────── */
	.menu-backdrop {
		position: fixed;
		inset: 0;
		z-index: 55;
		background: rgba(0, 0, 0, 0.4);
		display: flex;
		align-items: flex-end;
		justify-content: center;
		animation: fadeIn 0.15s ease;
	}

	.menu-sheet {
		width: 100%;
		max-width: 28rem;
		background: var(--surface);
		border-radius: 1.25rem 1.25rem 0 0;
		padding: 0.75rem 1rem calc(1rem + env(safe-area-inset-bottom));
		animation: slideUp 0.2s ease;
	}

	.menu-handle {
		width: 2rem;
		height: 0.25rem;
		background: var(--border);
		border-radius: 999px;
		margin: 0 auto 0.75rem;
	}

	.menu-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.875rem 0.75rem;
		border-radius: 0.75rem;
		text-decoration: none;
		color: var(--text-primary);
		font-size: 0.9rem;
		font-weight: 500;
		background: none;
		border: none;
		cursor: pointer;
		text-align: left;
		font: inherit;
		transition: background 0.15s;
	}

	.menu-item:active {
		background: rgba(232, 135, 158, 0.1);
	}

	.menu-item.active {
		color: var(--accent);
		background: rgba(232, 135, 158, 0.08);
	}

	.menu-divider {
		height: 1px;
		background: var(--border);
		margin: 0.25rem 0;
	}

	.menu-row {
		display: flex;
		gap: 0;
	}

	.menu-form {
		flex: 1;
	}

	.theme-btn,
	.logout-item {
		flex: 1;
	}

	.logout-item {
		color: var(--text-secondary);
	}

	/* ── Theme toggle (desktop only) ────────────────── */
	.theme-toggle-desktop {
		display: none;
		position: fixed;
		top: 1rem;
		right: 1rem;
		z-index: 100;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 999px;
		border: 1.5px solid var(--border);
		background: var(--surface);
		backdrop-filter: blur(8px);
		color: var(--text-muted);
		cursor: pointer;
		transition: all 0.2s;
		box-shadow: var(--shadow-card);
	}

	.theme-toggle-desktop:hover {
		color: var(--accent);
		border-color: var(--color-blush-300);
		background: var(--color-blush-50);
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes slideUp {
		from {
			transform: translateY(100%);
		}
		to {
			transform: translateY(0);
		}
	}

	@media (min-width: 640px) {
		.bottom-nav-desktop {
			display: flex;
		}

		.mobile-fab {
			display: none;
		}

		.menu-backdrop {
			display: none;
		}

		.theme-toggle-desktop {
			display: flex;
		}
	}
</style>
