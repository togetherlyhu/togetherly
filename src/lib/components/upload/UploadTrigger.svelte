<script lang="ts">
	import { Upload } from 'lucide-svelte';
	import { uploadQueue, uploadingCount } from '$lib/client/upload';

	let { onclick }: { onclick: () => void } = $props();

	const activeCount = $derived($uploadingCount);
</script>

<button
	type="button"
	class="upload-trigger"
	onclick={onclick}
	title="Feltöltés"
>
	<Upload class="h-5 w-5" />
	{#if activeCount > 0}
		<span class="badge">{activeCount}</span>
	{/if}
</button>

<style>
	.upload-trigger {
		position: fixed;
		bottom: 5.5rem;
		right: 1.25rem;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		border: none;
		background: linear-gradient(135deg, var(--color-blush-400), var(--color-rosegold-500));
		color: white;
		box-shadow:
			0 4px 12px rgba(232, 135, 158, 0.35),
			0 2px 4px rgba(0, 0, 0, 0.08);
		cursor: pointer;
		transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.upload-trigger:hover {
		transform: scale(1.08);
		box-shadow:
			0 6px 20px rgba(232, 135, 158, 0.4),
			0 3px 8px rgba(0, 0, 0, 0.1);
	}

	.upload-trigger:active {
		transform: scale(0.95);
	}

	.badge {
		position: absolute;
		top: -2px;
		right: -2px;
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		border-radius: 9px;
		background: var(--color-blush-600);
		color: white;
		font-size: 0.625rem;
		font-weight: 700;
		line-height: 1;
	}
</style>
