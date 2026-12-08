<script lang="ts">
	import { page } from '$app/state';
	import {
		Home,
		Calendar,
		Wand,
		Image as ImageIcon,
		Settings,
		Shield,
		Sun,
		Moon
	} from 'lucide-svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import LogoutForm from '$lib/components/navigation/LogoutForm.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		isAdmin?: boolean;
		hasPlus?: boolean;
	}

	let { isAdmin = false, hasPlus = false }: Props = $props();

	const navItems = [
		{ href: '/dashboard', icon: Home, label: 'Kezdőlap' },
		{ href: '/dashboard/calendar', icon: Calendar, label: 'Naptár' },
		{ href: '/dashboard/gallery', icon: ImageIcon, label: 'Galéria' },
		{ href: '/plan', icon: Wand, label: 'Tervezés' }
	];

	function isActive(href: string): boolean {
		const path = page.url.pathname;
		if (href === '/dashboard') return path === '/dashboard';
		return path.startsWith(href);
	}
</script>

<header
	class="sticky top-0 z-sticky hidden border-b border-border-subtle bg-surface-1/80 backdrop-blur-xl md:block"
>
	<div class="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
		<a href="/" class="flex items-center gap-2" aria-label="Togetherly főoldal">
			<Logo size="sm" showText />
			{#if hasPlus}
				<span class="plus-nav-badge">Plus</span>
			{/if}
		</a>

		<nav class="flex items-center gap-1">
			{#each navItems as item (item.href)}
				<a
					href={item.href}
					class={cn(
						'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
						isActive(item.href)
							? 'bg-status-planned-muted text-status-planned'
							: 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
					)}
				>
					<item.icon class="h-4 w-4" />
					{item.label}
				</a>
			{/each}
		</nav>

		<div class="ml-auto flex items-center gap-2">
			{#if isAdmin}
				<a
					href="/admin"
					class={cn(
						'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
						page.url.pathname.startsWith('/admin')
							? 'bg-status-idea-muted text-status-idea'
							: 'bg-status-idea-muted text-status-idea hover:brightness-95'
					)}
				>
					<Shield class="h-4 w-4" />
					Admin
				</a>
			{/if}
			<button
				type="button"
				class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-1 text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary active:scale-95"
				onclick={() => theme.toggle()}
				aria-label={theme.resolved === 'dark'
					? 'Világos téma bekapcsolása'
					: 'Sötét téma bekapcsolása'}
				title={theme.resolved === 'dark' ? 'Világos téma' : 'Sötét téma'}
			>
				{#if theme.resolved === 'dark'}
					<Sun class="h-4 w-4" />
				{:else}
					<Moon class="h-4 w-4" />
				{/if}
			</button>
			<a
				href="/dashboard/settings"
				class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-1 text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
				aria-label="Beállítások"
			>
				<Settings class="h-4 w-4" />
			</a>
			<LogoutForm
				buttonClass="inline-flex h-9 items-center gap-2 rounded-xl border border-border-subtle bg-surface-1 px-3 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
				labelClass="hidden lg:inline"
			/>
		</div>
	</div>
</header>

<style>
	.plus-nav-badge {
		display: inline-flex;
		align-items: center;
		background: linear-gradient(135deg, #e8749e, #b76e79);
		color: #fff;
		font-size: 0.65rem;
		font-weight: 700;
		padding: 0.15rem 0.45rem;
		border-radius: 999px;
		letter-spacing: 0.02em;
	}
</style>
