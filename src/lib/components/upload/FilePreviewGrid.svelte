<script lang="ts">
	import { X } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface PreviewItem {
		id: string;
		file: File;
		previewUrl?: string;
	}

	interface Props {
		items: PreviewItem[];
		onremove?: (id: string) => void;
		class?: string;
	}

	let { items, onremove, class: className }: Props = $props();

	function isImage(file: File): boolean {
		return file.type.startsWith('image/');
	}
</script>

<div class={cn('grid grid-cols-3 gap-2 sm:grid-cols-4', className)}>
	{#each items as item (item.id)}
		<div class="group relative aspect-square overflow-hidden rounded-xl bg-surface-2">
			{#if item.previewUrl || isImage(item.file)}
				{#if item.previewUrl}
					<img src={item.previewUrl} alt={item.file.name} class="h-full w-full object-cover" />
				{:else}
					<div class="flex h-full w-full items-center justify-center text-text-muted">
						<span class="text-xs">{item.file.name.split('.').pop()?.toUpperCase()}</span>
					</div>
				{/if}
			{:else}
				<div class="flex h-full w-full items-center justify-center text-text-muted">
					<span class="text-xs">{item.file.name.split('.').pop()?.toUpperCase()}</span>
				</div>
			{/if}
			{#if onremove}
				<button
					type="button"
					class="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink-900/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
					onclick={() => onremove(item.id)}
					aria-label="Eltávolítás"
				>
					<X class="h-3.5 w-3.5" />
				</button>
			{/if}
		</div>
	{/each}
</div>
