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

	$effect(() => {
		if (!open || typeof document === 'undefined') return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={open ? handleKeydown : undefined} />

{#if open}
	<div class="fixed inset-0 z-[200] flex items-end justify-center p-0 sm:items-center sm:p-6">
		<button
			type="button"
			aria-label="Bezárás"
			class="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
			transition:fade={{ duration: 200 }}
			onclick={onClose}
		></button>

		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby={titleId}
			class="relative w-full max-w-md rounded-t-2xl bg-[var(--surface-elevated)] p-6 shadow-card sm:rounded-2xl sm:p-8"
			transition:popIn
		>
			<button
				type="button"
				aria-label="Bezárás"
				class="absolute top-4 right-4 rounded-full p-1.5 text-ink-400 transition-colors hover:bg-mist-100 hover:text-ink-900"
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
