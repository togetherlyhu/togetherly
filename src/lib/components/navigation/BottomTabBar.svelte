<script lang="ts">
	import { page } from '$app/state';
	import {
		Home,
		CalendarDays,
		Image as ImageIcon,
		Heart,
		MoreHorizontal,
		Settings,
		Shield,
		ScrollText,
		FileText,
		Lock,
		Sun,
		Moon
	} from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { theme } from '$lib/stores/theme.svelte';
	import LogoutForm from '$lib/components/navigation/LogoutForm.svelte';

	interface Props {
		isAdmin?: boolean;
	}

	let { isAdmin = false }: Props = $props();
	let moreOpen = $state(false);

	const tabs = [
		{ href: '/dashboard', icon: Home, label: 'Kezdőlap' },
		{ href: '/dashboard/plans', icon: CalendarDays, label: 'Tervek', ariaLabel: 'Közös tervek' },
		{ href: '/dashboard/gallery', icon: ImageIcon, label: 'Galéria' },
		{ href: '/dashboard/together', icon: Heart, label: 'Együtt' }
	];

	function isActive(href: string): boolean {
		const path = page.url.pathname;
		if (href === '/dashboard') return path === '/dashboard';
		if (href === '/dashboard/plans') {
			return path.startsWith(href) || path === '/dashboard/calendar' || path === '/plan';
		}
		return path.startsWith(href);
	}
</script>

<nav
	class="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-sticky mx-auto max-w-lg rounded-2xl border border-border-subtle bg-surface-1/95 shadow-soft backdrop-blur-xl md:hidden"
>
	<div class="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
		{#each tabs as tab (tab.href)}
			<a
				href={tab.href}
				aria-label={tab.ariaLabel ?? tab.label}
				class={cn(
					'flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[0.65rem] font-medium transition-colors',
					isActive(tab.href)
						? 'bg-status-planned-muted text-status-planned'
						: 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
				)}
			>
				<tab.icon class="h-5 w-5" />
				{tab.label}
			</a>
		{/each}
		<button
			type="button"
			class="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[0.65rem] font-medium text-text-secondary transition-colors hover:bg-surface-2 hover:text-text-primary"
			onclick={() => (moreOpen = !moreOpen)}
			aria-label="Több"
		>
			<MoreHorizontal class="h-5 w-5" />
			Több
		</button>
	</div>
</nav>

{#if moreOpen}
	<div class="fixed inset-0 z-modal md:hidden">
		<button
			type="button"
			class="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
			aria-label="Menü bezárása"
			onclick={() => (moreOpen = false)}
			transition:fade={{ duration: 180 }}
		></button>
		<div
			class="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border-subtle bg-surface-1 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
			role="dialog"
			aria-modal="true"
			aria-label="További menüpontok"
			tabindex="-1"
			transition:fly={{ y: 40, duration: 240, easing: cubicOut }}
		>
			<div class="mx-auto mb-3 h-1 w-10 rounded-full bg-border-subtle"></div>
			<div class="flex flex-col gap-1">
				<a
					href="/dashboard/settings"
					class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<Settings class="h-4 w-4" /> Beállítások
				</a>
				<a
					href="/changelog"
					class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<ScrollText class="h-4 w-4" /> Frissítések
				</a>
				<a
					href="/terms"
					class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<FileText class="h-4 w-4" /> Felhasználási feltételek
				</a>
				<a
					href="/privacy"
					class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<Lock class="h-4 w-4" /> Adatvédelem
				</a>
				{#if isAdmin}
					<a
						href="/admin"
						class="flex min-h-12 w-full items-center gap-3 rounded-xl bg-status-idea-muted px-3 py-3 text-sm font-medium text-status-idea transition-colors hover:brightness-95"
						onclick={() => (moreOpen = false)}
					>
						<Shield class="h-4 w-4" /> Admin
					</a>
				{/if}
				<button
					type="button"
					class="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-text-primary transition-colors hover:bg-surface-2 active:scale-[0.99]"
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
					<span>{theme.resolved === 'dark' ? 'Világos téma' : 'Sötét téma'}</span>
				</button>
				<LogoutForm
					buttonClass="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2"
					iconClass="h-4 w-4"
					class="contents"
				/>
			</div>
		</div>
	</div>
{/if}
