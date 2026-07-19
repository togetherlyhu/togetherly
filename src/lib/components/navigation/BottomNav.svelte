<script lang="ts">
	import { enhance } from '$app/forms';
	import { Home, Calendar, Heart, Lightbulb, Shield, LogOut } from 'lucide-svelte';
	import { theme } from '$lib/stores/theme.svelte';

	interface Props {
		activeTab: 'home' | 'calendar';
		isAdmin?: boolean;
	}

	let { activeTab, isAdmin = false }: Props = $props();
</script>

<nav class="bottom-nav">
	<a href="/dashboard" class="bottom-nav-item" class:active={activeTab === 'home'}>
		<Home class="h-5 w-5" />
		<span>Kezdőlap</span>
		<span class="active-dot"></span>
	</a>
	<a href="/dashboard/calendar" class="bottom-nav-item" class:active={activeTab === 'calendar'}>
		<Calendar class="h-5 w-5" />
		<span>Naptár</span>
		<span class="active-dot"></span>
	</a>
	<span class="bottom-nav-item disabled">
		<Heart class="h-5 w-5" />
		<span>Emlékek</span>
	</span>
	<span class="bottom-nav-item disabled">
		<Lightbulb class="h-5 w-5" />
		<span>Ötletek</span>
	</span>
	<button type="button" class="bottom-nav-item theme-toggle" onclick={() => theme.cycle()} aria-label="Téma váltás">
		{#if theme.resolved === 'dark'}
			<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
			</svg>
		{:else}
			<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<circle cx="12" cy="12" r="5"/>
				<line x1="12" y1="1" x2="12" y2="3"/>
				<line x1="12" y1="21" x2="12" y2="23"/>
				<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
				<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
				<line x1="1" y1="12" x2="3" y2="12"/>
				<line x1="21" y1="12" x2="23" y2="12"/>
				<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
				<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
			</svg>
		{/if}
		<span>{theme.mode === 'system' ? 'Rendszer' : theme.resolved === 'dark' ? 'Sötét' : 'Világos'}</span>
	</button>
	{#if isAdmin}
		<a href="/admin" class="bottom-nav-item">
			<Shield class="h-5 w-5" />
			<span>Admin</span>
			<span class="active-dot"></span>
		</a>
	{/if}
	<form method="POST" action="/auth/logout" use:enhance>
		<button type="submit" class="bottom-nav-item logout-btn">
			<LogOut class="h-5 w-5" />
			<span>Kijelentkezés</span>
		</button>
	</form>
</nav>

<style>
	.bottom-nav {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		display: flex;
		justify-content: center;
		gap: 0;
		background: var(--surface);
		backdrop-filter: blur(16px);
		border-top: 1px solid var(--border);
		padding: 0.5rem 0.5rem;
		padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
		z-index: 50;
	}

	.bottom-nav-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.15rem;
		padding: 0.4rem 0.75rem;
		border-radius: 0.75rem;
		text-decoration: none;
		color: var(--text-muted);
		font-size: 0.65rem;
		font-weight: 500;
		transition: all 0.2s;
		white-space: nowrap;
		position: relative;
	}

	.bottom-nav-item:hover {
		color: var(--accent);
		background: rgba(232, 135, 158, 0.08);
	}

	.bottom-nav-item.active {
		color: var(--accent);
		background: rgba(232, 135, 158, 0.1);
	}

	.bottom-nav-item.disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	.logout-btn {
		background: none;
		border: none;
		cursor: pointer;
		font: inherit;
	}

	.theme-toggle {
		background: none;
		border: none;
		cursor: pointer;
		font: inherit;
	}

	.active-dot {
		display: none;
	}

	@media (max-width: 639px) {
		.bottom-nav-item span {
			display: none;
		}

		.bottom-nav-item {
			padding: 0.5rem 1rem;
			gap: 0.25rem;
		}

		.active-dot {
			display: block;
			width: 4px;
			height: 4px;
			border-radius: 50%;
			background: var(--accent);
			position: absolute;
			bottom: 0.1rem;
		}

		.bottom-nav-item:not(.active) .active-dot {
			display: none;
		}
	}

	@media (min-width: 640px) {
		.bottom-nav {
			padding: 0.5rem 1rem;
		}

		.bottom-nav-item {
			padding: 0.5rem 1.25rem;
			font-size: 0.7rem;
		}
	}
</style>
