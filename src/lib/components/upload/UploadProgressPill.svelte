<script lang="ts">
	import { uploadQueue, uploadingCount } from '$lib/client/upload';
	import { Upload, ChevronUp } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		onclick?: () => void;
		class?: string;
	}

	let { onclick, class: className }: Props = $props();

	const activeCount = $derived($uploadingCount);
	const totalCount = $derived($uploadQueue.length);
	const completedCount = $derived($uploadQueue.filter((u) => u.status === 'completed').length);
	const aggregateProgress = $derived(
		totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
	);
	const visible = $derived(totalCount > 0);
</script>

{#if visible}
	<button
		type="button"
		class={cn(
			'fixed bottom-20 left-4 z-sticky flex items-center gap-2 rounded-full bg-surface-1 px-4 py-2.5 shadow-glow border border-border-subtle transition-all duration-300 hover:scale-105',
			className
		)}
		{onclick}
	>
		<span class="relative flex h-8 w-8 items-center justify-center">
			<svg class="h-8 w-8 -rotate-90" viewBox="0 0 32 32">
				<circle cx="16" cy="16" r="14" fill="none" stroke="var(--border-subtle)" stroke-width="3" />
				<circle
					cx="16"
					cy="16"
					r="14"
					fill="none"
					stroke="var(--color-status-planned)"
					stroke-width="3"
					stroke-dasharray={2 * Math.PI * 14}
					stroke-dashoffset={2 * Math.PI * 14 * (1 - aggregateProgress / 100)}
					class="transition-all duration-300"
				/>
			</svg>
			<Upload class="absolute h-3.5 w-3.5 text-status-planned" />
		</span>
		<span class="text-sm font-medium text-text-primary">
			{#if totalCount === 0}
				Feltöltés
			{:else if activeCount > 0}
				Feltöltés {completedCount}/{totalCount}
			{:else}
				{completedCount} kész
			{/if}
		</span>
		<ChevronUp class="h-4 w-4 text-text-muted" />
	</button>
{/if}
