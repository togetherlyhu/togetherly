<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from 'lucide-svelte';
	import { fade } from 'svelte/transition';

	let {
		open = $bindable(false),
		title,
		children,
		onclose
	}: {
		open: boolean;
		title: string;
		children: Snippet;
		onclose?: () => void;
	} = $props();

	function close() {
		open = false;
		onclose?.();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') close();
	}

	$effect(() => {
		if (!open || typeof document === 'undefined') return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = prev;
		};
	});
</script>

<svelte:window onkeydown={open ? handleKeydown : undefined} />

{#if open}
	<div class="drawer-overlay" transition:fade={{ duration: 200 }}>
		<button
			type="button"
			aria-label="Bezárás"
			class="drawer-backdrop"
			onclick={close}
		></button>

		<aside class="drawer-panel">
			<div class="drawer-header">
				<h2 class="font-serif text-xl text-ink-900">{title}</h2>
				<button
					type="button"
					aria-label="Bezárás"
					class="close-btn"
					onclick={close}
				>
					<X class="h-5 w-5" />
				</button>
			</div>

			<div class="drawer-content">
				{@render children()}
			</div>
		</aside>
	</div>
{/if}

<style>
	.drawer-overlay {
		position: fixed;
		inset: 0;
		z-index: 150;
		display: flex;
		justify-content: flex-end;
	}

	.drawer-backdrop {
		position: absolute;
		inset: 0;
		background: rgba(43, 34, 48, 0.3);
		backdrop-filter: blur(4px);
		border: none;
		cursor: pointer;
	}

	.drawer-panel {
		position: relative;
		width: 100%;
		max-width: 560px;
		background: var(--surface-elevated);
		box-shadow: -4px 0 24px rgba(43, 34, 48, 0.15);
		display: flex;
		flex-direction: column;
		animation: slideIn 300ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (max-width: 640px) {
		.drawer-panel {
			max-width: 100%;
		}
	}

	.drawer-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1.25rem 1.5rem;
		border-bottom: 1px solid var(--color-blush-100);
	}

	.close-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		border: none;
		background: transparent;
		color: var(--color-ink-400);
		cursor: pointer;
		transition: all 0.2s;
	}

	.close-btn:hover {
		background: var(--color-mist-100);
		color: var(--color-ink-900);
	}

	.drawer-content {
		flex: 1;
		overflow-y: auto;
		padding: 1.5rem;
	}

	@keyframes slideIn {
		from {
			transform: translateX(100%);
		}
		to {
			transform: translateX(0);
		}
	}
</style>
