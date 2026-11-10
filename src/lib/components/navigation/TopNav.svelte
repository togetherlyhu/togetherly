<script lang="ts">
	import { page } from '$app/state';
	import { Home, Calendar, Wand, Image as ImageIcon, Settings, LogOut, Sun, Moon, Monitor, Upload } from 'lucide-svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { theme } from '$lib/stores/theme.svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		isAdmin?: boolean;
		onupload?: () => void;
	}

	let { isAdmin = false, onupload }: Props = $props();

	const navItems = [
		{ href: '/dashboard', icon: Home, label: 'Kezdőlap' },
		{ href: '/dashboard/calendar', icon: Calendar, label: 'Naptár' },
		{ href: '/plan', icon: Wand, label: 'Tervezés' },
		{ href: '/dashboard/gallery', icon: ImageIcon, label: 'Galéria' }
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
		<a href="/dashboard" class="flex items-center gap-2">
			<Logo size="sm" showText />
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
			{#if isAdmin}
				<a
					href="/admin"
					class={cn(
						'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
						page.url.pathname.startsWith('/admin')
							? 'bg-status-planned-muted text-status-planned'
							: 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
					)}
				>
					<Settings class="h-4 w-4" />
					Admin
				</a>
			{/if}
		</nav>

		<div class="ml-auto flex items-center gap-2">
			{#if onupload}
				<button
					type="button"
					class="inline-flex h-9 items-center gap-2 rounded-xl bg-status-planned px-3 text-sm font-medium text-white shadow-glow transition-colors hover:bg-status-idea"
					onclick={onupload}
					aria-label="Feltöltés"
				>
					<Upload class="h-4 w-4" />
					<span class="hidden lg:inline">Feltöltés</span>
				</button>
			{/if}
			<button
				type="button"
				class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-1 text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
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
			<a
				href="/dashboard/settings"
				class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-1 text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
				aria-label="Beállítások"
			>
				<Settings class="h-4 w-4" />
			</a>
			<form method="POST" action="/auth/logout" class="contents">
				<button
					type="submit"
					class="inline-flex h-9 items-center gap-2 rounded-xl border border-border-subtle bg-surface-1 px-3 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
				>
					<LogOut class="h-4 w-4" />
					<span class="hidden lg:inline">Kijelentkezés</span>
				</button>
			</form>
		</div>
	</div>
</header>