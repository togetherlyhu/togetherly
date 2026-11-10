<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount, onDestroy } from 'svelte';
	import {
		Search,
		Users,
		Heart,
		Calendar,
		BookOpen,
		FolderOpen,
		ScrollText,
		Settings,
		LayoutDashboard,
		X
	} from 'lucide-svelte';

	interface Result {
		type: string;
		id: string;
		title: string;
		description: string;
		href: string;
	}

	let { open = $bindable(false) } = $props();

	let query = $state('');
	let results = $state<Result[]>([]);
	let loading = $state(false);
	let selectedIndex = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	const quickCommands = [
		{ label: 'Kezelőpult', href: '/admin', icon: LayoutDashboard },
		{ label: 'Felhasználók', href: '/admin/participants', icon: Users },
		{ label: 'Párok', href: '/admin/couples', icon: Heart },
		{ label: 'Randik', href: '/admin/dates', icon: Calendar },
		{ label: 'Emlékek', href: '/admin/memories', icon: BookOpen },
		{ label: 'Fájlok', href: '/admin/files', icon: FolderOpen },
		{ label: 'Változásnapló', href: '/admin/changelog', icon: ScrollText },
		{ label: 'Beállítások', href: '/admin/settings', icon: Settings }
	];

	const visibleResults = $derived(query.trim().length >= 2 ? results : []);

	function typeLabel(type: string): string {
		switch (type) {
			case 'user':
				return 'Felhasználó';
			case 'couple':
				return 'Pár';
			case 'date':
				return 'Randi';
			case 'memory':
				return 'Emlék';
			case 'file':
				return 'Fájl';
			case 'changelog':
				return 'Changelog';
			default:
				return type;
		}
	}

	async function search(q: string) {
		if (q.trim().length < 2) {
			results = [];
			return;
		}
		loading = true;
		try {
			const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`);
			if (res.ok) {
				const data = await res.json();
				results = data.results ?? [];
				selectedIndex = 0;
			}
		} catch {
			results = [];
		} finally {
			loading = false;
		}
	}

	function handleInput(value: string) {
		query = value;
		if (debounceTimer) clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => search(value), 250);
	}

	function close() {
		open = false;
		query = '';
		results = [];
		selectedIndex = 0;
	}

	function navigate(href: string) {
		close();
		goto(href);
	}

	function handleKeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			open = !open;
			return;
		}

		if (!open) return;

		if (event.key === 'Escape') {
			event.preventDefault();
			close();
			return;
		}

		const list =
			query.trim().length >= 2
				? results
				: quickCommands.map((c) => ({
						type: 'command',
						id: c.href,
						title: c.label,
						description: '',
						href: c.href
					}));

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			selectedIndex = Math.min(selectedIndex + 1, Math.max(list.length - 1, 0));
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			selectedIndex = Math.max(selectedIndex - 1, 0);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const item = list[selectedIndex];
			if (item) navigate(item.href);
		}
	}

	onMount(() => {
		window.addEventListener('keydown', handleKeydown);
	});

	onDestroy(() => {
		if (typeof window !== 'undefined') {
			window.removeEventListener('keydown', handleKeydown);
		}
		if (debounceTimer) clearTimeout(debounceTimer);
	});

	$effect(() => {
		if (open) {
			setTimeout(() => inputEl?.focus(), 50);
		}
	});
</script>

{#if open}
	<div
		class="palette-backdrop"
		onclick={close}
		onkeydown={(e) => e.key === 'Escape' && close()}
		role="presentation"
		tabindex="-1"
	>
		<div
			class="palette-modal"
			role="dialog"
			aria-modal="true"
			tabindex="-1"
			aria-label="Parancspaletta"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
		>
			<div class="palette-search">
				<Search class="h-4 w-4 text-text-muted" />
				<input
					bind:this={inputEl}
					type="text"
					placeholder="Keresés vagy parancs..."
					value={query}
					oninput={(e) => handleInput((e.target as HTMLInputElement).value)}
				/>
				<button class="close-btn" onclick={close} aria-label="Bezárás">
					<X class="h-4 w-4" />
				</button>
			</div>

			<div class="palette-results">
				{#if loading}
					<div class="palette-state">Keresés...</div>
				{:else if query.trim().length >= 2}
					{#if visibleResults.length === 0}
						<div class="palette-state">Nincs találat.</div>
					{:else}
						{#each visibleResults as result, i (result.type + result.id)}
							<button
								class="palette-item"
								class:selected={i === selectedIndex}
								onclick={() => navigate(result.href)}
								onmouseenter={() => (selectedIndex = i)}
							>
								<span class="result-type">{typeLabel(result.type)}</span>
								<span class="result-title">{result.title}</span>
								{#if result.description}
									<span class="result-desc">{result.description}</span>
								{/if}
							</button>
						{/each}
					{/if}
				{:else}
					<div class="palette-section-label">Gyors navigáció</div>
					{#each quickCommands as command, i (command.href)}
						{@const Icon = command.icon}
						<button
							class="palette-item"
							class:selected={i === selectedIndex}
							onclick={() => navigate(command.href)}
							onmouseenter={() => (selectedIndex = i)}
						>
							<Icon class="h-4 w-4 text-text-muted" />
							<span class="result-title">{command.label}</span>
						</button>
					{/each}
				{/if}
			</div>

			<div class="palette-footer">
				<span><kbd>↑</kbd><kbd>↓</kbd> navigáció</span>
				<span><kbd>Enter</kbd> megnyitás</span>
				<span><kbd>Esc</kbd> bezárás</span>
			</div>
		</div>
	</div>
{/if}

<style>
	.palette-backdrop {
		position: fixed;
		inset: 0;
		z-index: 100;
		background: rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: flex-start;
		justify-content: center;
		padding-top: 15vh;
	}

	.palette-modal {
		width: 100%;
		max-width: 640px;
		background: var(--surface-1);
		border: 1px solid var(--border-subtle);
		border-radius: 16px;
		box-shadow: var(--shadow-xl, 0 25px 50px -12px rgba(0, 0, 0, 0.25));
		overflow: hidden;
	}

	.palette-search {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border-subtle);
	}

	.palette-search input {
		flex: 1;
		border: none;
		background: transparent;
		color: var(--text-primary);
		font-size: 1rem;
		outline: none;
	}

	.close-btn {
		background: none;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		padding: 0.25rem;
		border-radius: 6px;
	}

	.close-btn:hover {
		background: var(--surface-2);
		color: var(--text-primary);
	}

	.palette-results {
		max-height: 400px;
		overflow-y: auto;
		padding: 0.5rem;
	}

	.palette-state {
		padding: 2rem 1rem;
		text-align: center;
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	.palette-section-label {
		padding: 0.5rem 0.75rem;
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-muted);
	}

	.palette-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.625rem 0.75rem;
		border: none;
		background: transparent;
		border-radius: 8px;
		cursor: pointer;
		text-align: left;
		color: var(--text-primary);
		font-size: 0.875rem;
		transition: background 0.15s;
	}

	.palette-item:hover,
	.palette-item.selected {
		background: var(--surface-2);
	}

	.result-type {
		font-size: 0.65rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-blush-500, var(--accent));
		min-width: 70px;
	}

	.result-title {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.result-desc {
		font-size: 0.75rem;
		color: var(--text-muted);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		max-width: 200px;
	}

	.palette-footer {
		display: flex;
		gap: 1rem;
		padding: 0.75rem 1.25rem;
		border-top: 1px solid var(--border-subtle);
		font-size: 0.7rem;
		color: var(--text-muted);
	}

	.palette-footer kbd {
		display: inline-block;
		padding: 0.1rem 0.35rem;
		margin: 0 0.15rem;
		border-radius: 4px;
		background: var(--surface-2);
		border: 1px solid var(--border-subtle);
		font-family: monospace;
	}
</style>
