<script lang="ts">
	import type { Snippet } from 'svelte';
	import { reportClientError } from '$lib/client/errorCapture';
	import { AlertTriangle } from 'lucide-svelte';

	let {
		componentName,
		children,
		fallback
	}: {
		componentName?: string;
		children: Snippet;
		fallback?: Snippet;
	} = $props();

	let hasError = $state(false);
	let error = $state<Error | null>(null);

	function _handleError(event: Event): void {
		const errorEvent = event as ErrorEvent;
		hasError = true;
		error = errorEvent.error ?? new Error(errorEvent.message ?? 'Component error');

		reportClientError({
			type: 'component_crash',
			message: error?.message ?? 'Unknown error',
			stack: error?.stack ?? '',
			component: componentName
		});
	}
</script>

{#if hasError}
	{#if fallback}
		{@render fallback()}
	{:else}
		<div class="error-boundary">
			<div class="error-content">
				<AlertTriangle class="h-8 w-8 text-red-500" />
				<p class="text-sm font-medium text-ink-900">Valami hiba történt</p>
				<p class="text-xs text-ink-400">{error?.message ?? 'Ismeretlen hiba'}</p>
				<button
					class="retry-btn"
					onclick={() => {
						hasError = false;
						error = null;
					}}
				>
					Újrapróbálás
				</button>
			</div>
		</div>
	{/if}
{:else}
	{@render children()}
{/if}

<style>
	.error-boundary {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 2rem;
		border-radius: 16px;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
	}
	.error-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		text-align: center;
	}
	.retry-btn {
		margin-top: 0.5rem;
		padding: 0.5rem 1rem;
		border-radius: 10px;
		background: linear-gradient(135deg, var(--accent), var(--color-rosegold-500));
		color: white;
		font-size: 0.8rem;
		font-weight: 500;
		border: none;
		cursor: pointer;
		transition: opacity 0.2s;
	}
	.retry-btn:hover {
		opacity: 0.9;
	}
</style>
