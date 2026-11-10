<script lang="ts">
	import { CircleCheck, CircleAlert, Info, X } from 'lucide-svelte';
	import type { ToastMessage } from '$lib/stores/toast.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		toast: ToastMessage;
	}

	let { toast }: Props = $props();

	const iconByVariant = {
		success: CircleCheck,
		error: CircleAlert,
		info: Info
	} as const;

	const variantClasses = {
		success: 'border-blush-300 text-blush-700 [&_.toast-icon]:text-blush-600',
		error: 'border-rosegold-500/40 text-rosegold-700 [&_.toast-icon]:text-rosegold-700',
		info: 'border-mist-400 text-ink-900 [&_.toast-icon]:text-ink-600'
	} as const;

	const Icon = $derived(iconByVariant[toast.variant]);
</script>

<div
	role="status"
	class={cn(
		'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-[var(--surface-elevated)]/95 p-4 shadow-card backdrop-blur',
		variantClasses[toast.variant]
	)}
>
	<Icon class="toast-icon mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
	<p class="flex-1 text-sm leading-snug text-ink-900">{toast.message}</p>
	<button
		type="button"
		aria-label="Értesítés bezárása"
		class="shrink-0 rounded-full p-1 text-text-muted transition-colors hover:bg-surface-2 hover:text-text-primary"
		onclick={() => toastStore.dismiss(toast.id)}
	>
		<X class="h-4 w-4" aria-hidden="true" />
	</button>
</div>
