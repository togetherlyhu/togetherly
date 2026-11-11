<script lang="ts">
	import { enhance } from '$app/forms';
	import { LogOut } from 'lucide-svelte';

	interface Props {
		class?: string;
		buttonClass?: string;
		iconClass?: string;
		labelClass?: string;
		label?: string;
	}

	let {
		class: className = 'contents',
		buttonClass = '',
		iconClass = 'h-4 w-4',
		labelClass = '',
		label = 'Kijelentkezés'
	}: Props = $props();

	let confirmationDialog: HTMLDialogElement | undefined = $state();
</script>

<button
	type="button"
	class={buttonClass}
	onclick={() => confirmationDialog?.showModal()}
	aria-label="Kijelentkezés"
>
	<LogOut class={iconClass} />
	<span class={labelClass}>{label}</span>
</button>

<dialog
	bind:this={confirmationDialog}
	class="logout-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-surface-2 p-6 text-text-primary shadow-card backdrop:bg-ink-900/40 backdrop:backdrop-blur-sm sm:p-8"
	onclick={(event) => {
		if (event.target === confirmationDialog) confirmationDialog?.close();
	}}
>
	<form method="POST" action="/auth/logout" use:enhance class={className}>
		<h2 class="pr-8 font-serif text-2xl text-ink-900">Kijelentkezés</h2>
		<p class="mt-2 text-sm text-ink-600">Biztosan szeretnél kijelentkezni?</p>
		<div class="mt-5 flex justify-end gap-3">
			<button
				type="button"
				class="logout-cancel-button rounded-xl border px-4 py-2 text-sm font-medium transition-colors"
				onclick={() => confirmationDialog?.close()}
			>
				Mégse
			</button>
			<button
				type="submit"
				class="logout-confirm-button rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition duration-150 active:scale-[0.98]"
			>
				Kijelentkezés
			</button>
		</div>
	</form>
</dialog>

<style>
	.logout-dialog::backdrop {
		background: rgb(0 0 0 / 40%);
		backdrop-filter: blur(4px);
	}

	.logout-confirm-button {
		background-color: var(--accent);
	}

	.logout-confirm-button:hover {
		background-color: var(--accent-hover);
	}

	.logout-cancel-button {
		border-color: var(--border-strong);
		background-color: var(--surface);
		color: var(--text-primary);
	}

	.logout-cancel-button:hover {
		background-color: var(--surface-3);
	}

	.logout-dialog[open] {
		animation: dialog-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes dialog-in {
		from {
			opacity: 0;
			transform: translateY(14px) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.logout-dialog[open] {
			animation: none;
		}
	}
</style>
