<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from 'lucide-svelte';
	import { fade } from 'svelte/transition';
	import { popIn } from '$lib/motion/transitions';

	interface Props {
		open: boolean;
		title: string;
		description?: string;
		children: Snippet;
		onClose: () => void;
	}

	let { open, title, description, children, onClose }: Props = $props();

	const titleId = `dialog-title-${crypto.randomUUID()}`;

	let dialogRef: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!open || typeof document === 'undefined') return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		// Focus first focusable element
		setTimeout(() => {
			const focusable = dialogRef?.querySelector<HTMLElement>(
				'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
			);
			focusable?.focus();
		}, 0);

		function handleTab(e: KeyboardEvent) {
			if (e.key !== 'Tab' || !dialogRef) return;
			const focusables = Array.from(
				dialogRef.querySelectorAll<HTMLElement>(
					'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
				)
			).filter((el) => !el.hasAttribute('disabled'));
			if (focusables.length === 0) return;
			const first = focusables[0];
			const last = focusables[focusables.length - 1];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		}

		document.addEventListener('keydown', handleTab);
		return () => {
			document.body.style.overflow = previousOverflow;
			document.removeEventListener('keydown', handleTab);
		};
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={open ? handleKeydown : undefined} />

{#if open}
	<div class="fixed inset-0 z-200 flex items-end justify-center p-0 sm:items-center sm:p-6">
		<button
			type="button"
			aria-label="Bezárás"
			class="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
			transition:fade={{ duration: 200 }}
			onclick={onClose}
		></button>

		<div
			bind:this={dialogRef}
			role="dialog"
			aria-modal="true"
			aria-labelledby={titleId}
			class="relative w-full max-w-md rounded-2xl bg-surface-2 p-6 shadow-card sm:p-8"
			transition:popIn
		>
			<button
				type="button"
				aria-label="Bezárás"
				class="dialog-close absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-colors"
				onclick={onClose}
			>
				<X class="h-5 w-5" aria-hidden="true" />
			</button>

			<h2 id={titleId} class="pr-8 font-serif text-2xl text-ink-900">{title}</h2>
			{#if description}
				<p class="mt-2 text-sm text-ink-600">{description}</p>
			{/if}

			<div class="mt-5">
				{@render children()}
			</div>
		</div>
	</div>
{/if}

<style>
	.dialog-close {
		border: 1px solid var(--border-strong);
		background: var(--surface-1);
		color: var(--text-primary);
	}

	.dialog-close:hover {
		background: var(--surface-3);
	}

	.dialog-close:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
