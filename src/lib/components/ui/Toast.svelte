<script lang="ts">
	import { CircleCheck, CircleAlert, AlertTriangle, Info, X } from 'lucide-svelte';
	import type { ToastMessage } from '$lib/stores/toast.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		toast: ToastMessage;
	}

	let { toast }: Props = $props();

	const variantClasses = {
		success: 'border-blush-300 text-blush-700 [&_.toast-icon]:text-blush-600',
		error: 'border-rosegold-500/40 text-rosegold-700 [&_.toast-icon]:text-rosegold-700',
		warning: 'border-amber-400/50 text-amber-700 [&_.toast-icon]:text-amber-700',
		info: 'border-mist-400 text-ink-900 [&_.toast-icon]:text-ink-600'
	} as const;

	const iconByVariant = {
		success: CircleCheck,
		error: CircleAlert,
		warning: AlertTriangle,
		info: Info
	} as const;
	const Icon = $derived(iconByVariant[toast.variant]);
</script>

<div
	role="status"
	data-variant={toast.variant}
	class={cn(
		'toast-card pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-(--surface-elevated)/95 p-4 shadow-card backdrop-blur',
		variantClasses[toast.variant]
	)}
>
	<Icon class="toast-icon mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
	<p class="toast-message flex-1 text-sm leading-snug">{toast.message}</p>
	<button
		type="button"
		aria-label="Értesítés bezárása"
		class="toast-dismiss shrink-0 rounded-full p-1 transition-colors"
		onclick={() => toastStore.dismiss(toast.id)}
	>
		<X class="h-4 w-4" aria-hidden="true" />
	</button>
</div>

<style>
	.toast-card[data-variant='success'] {
		border-color: #83b98a;
		border-left-width: 4px;
		background: #f0fbf1;
	}

	.toast-card[data-variant='success'] .toast-message {
		color: #244b2c;
	}

	.toast-card[data-variant='success'] :global(.toast-icon) {
		color: #347b42;
	}

	.toast-message {
		color: var(--text-primary);
	}

	.toast-dismiss {
		color: var(--text-secondary);
	}

	.toast-dismiss:hover {
		background: var(--surface-3);
		color: var(--text-primary);
	}

	:global(.dark) .toast-card[data-variant='success'] {
		border-color: #5bc87a;
		background: #173925;
		box-shadow:
			0 12px 36px rgba(0, 0, 0, 0.52),
			0 0 0 1px rgba(91, 200, 122, 0.18);
	}

	:global(.dark) .toast-card[data-variant='success'] .toast-message {
		color: #f3fff5;
	}

	:global(.dark) .toast-card[data-variant='success'] :global(.toast-icon) {
		color: #8be6a2;
	}

	.toast-card[data-variant='warning'] {
		border-color: #d3a443;
		border-left-width: 4px;
		background: #fff8e6;
	}

	.toast-card[data-variant='error'],
	.toast-card[data-variant='info'] {
		border-left-width: 4px;
	}

	.toast-card[data-variant='warning'] .toast-message {
		color: #5c4312;
	}

	:global(.dark) .toast-card[data-variant='warning'] {
		border-color: #e5b84f;
		background: #382d17;
	}

	:global(.dark) .toast-card[data-variant='warning'] .toast-message {
		color: #fff3d3;
	}

	:global(.dark) .toast-card[data-variant='warning'] :global(.toast-icon) {
		color: #f2c967;
	}

	:global(.dark) .toast-card[data-variant='error'] {
		border-color: #df7079;
		background: #3a2024;
	}

	:global(.dark) .toast-card[data-variant='error'] .toast-message {
		color: #ffe9ea;
	}

	:global(.dark) .toast-card[data-variant='error'] :global(.toast-icon) {
		color: #ff8994;
	}
</style>
