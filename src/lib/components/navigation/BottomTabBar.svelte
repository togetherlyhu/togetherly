<script lang="ts">
	import { page } from '$app/state';
	import {
		Home,
		Calendar,
		Wand,
		Image as ImageIcon,
		MoreHorizontal,
		Settings,
		LogOut,
		ScrollText
	} from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		isAdmin?: boolean;
	}

	let { isAdmin = false }: Props = $props();
	let moreOpen = $state(false);

	const tabs = [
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

<nav
	class="fixed inset-x-0 bottom-0 z-sticky border-t border-border-subtle bg-surface-1/95 backdrop-blur-xl md:hidden"
>
	<div class="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
		{#each tabs as tab (tab.href)}
			<a
				href={tab.href}
				class={cn(
					'flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.65rem] font-medium transition-colors',
					isActive(tab.href) ? 'text-status-planned' : 'text-text-secondary'
				)}
			>
				<tab.icon class="h-5 w-5" />
				{tab.label}
			</a>
		{/each}
		<button
			type="button"
			class="flex flex-1 flex-col items-center gap-0.5 py-2 text-[0.65rem] font-medium text-text-secondary"
			onclick={() => (moreOpen = !moreOpen)}
			aria-label="Több"
		>
			<MoreHorizontal class="h-5 w-5" />
			Több
		</button>
	</div>
</nav>

{#if moreOpen}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-modal md:hidden"
		onclick={() => (moreOpen = false)}
		role="button"
		tabindex="0"
		aria-label="Menü bezárása"
		onkeydown={(e) => e.key === 'Escape' && (moreOpen = false)}
	>
		<div class="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"></div>
		<div
			class="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border-subtle bg-surface-1 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
			onclick={(e) => e.stopPropagation()}
			role="dialog"
			aria-modal="true"
			aria-label="További menüpontok"
			tabindex="-1"
		>
			<div class="mx-auto mb-3 h-1 w-10 rounded-full bg-border-subtle"></div>
			<div class="grid grid-cols-2 gap-2">
				<a
					href="/dashboard/settings"
					class="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium text-text-primary hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<Settings class="h-4 w-4" /> Beállítások
				</a>
				<a
					href="/changelog"
					class="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium text-text-primary hover:bg-surface-2"
					onclick={() => (moreOpen = false)}
				>
					<ScrollText class="h-4 w-4" /> Frissítések
				</a>
				{#if isAdmin}
					<a
						href="/admin"
						class="flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium text-text-primary hover:bg-surface-2"
						onclick={() => (moreOpen = false)}
					>
						<Settings class="h-4 w-4" /> Admin
					</a>
				{/if}
				<form method="POST" action="/auth/logout" class="contents">
					<button
						type="submit"
						class="flex w-full items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium text-text-secondary hover:bg-surface-2"
					>
						<LogOut class="h-4 w-4" /> Kijelentkezés
					</button>
				</form>
			</div>
		</div>
	</div>
{/if}
