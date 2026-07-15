<script lang="ts">
	import { enhance } from '$app/forms';
	import { Home, Calendar, Heart, Lightbulb, Shield, LogOut } from 'lucide-svelte';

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
		background: rgba(255, 255, 255, 0.9);
		backdrop-filter: blur(16px);
		border-top: 1px solid #f0d0d0;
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
		color: #999;
		font-size: 0.65rem;
		font-weight: 500;
		transition: all 0.2s;
		white-space: nowrap;
		position: relative;
	}

	.bottom-nav-item:hover {
		color: #e8879e;
		background: rgba(232, 135, 158, 0.08);
	}

	.bottom-nav-item.active {
		color: #e8879e;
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
			background: #e8749e;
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
