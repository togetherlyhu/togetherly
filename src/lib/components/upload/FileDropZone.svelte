<script lang="ts">
	import { cn } from '$lib/utils/cn';

	let {
		ondrop,
		children,
		class: className
	}: {
		ondrop: (files: File[]) => void;
		children?: import('svelte').Snippet;
		class?: string;
	} = $props();

	let isDragging = $state(false);
	let dragCounter = $state(0);

	function handleDragEnter(e: DragEvent) {
		e.preventDefault();
		dragCounter++;
		if (e.dataTransfer?.types.includes('Files')) {
			isDragging = true;
		}
	}

	function handleDragLeave(e: DragEvent) {
		e.preventDefault();
		dragCounter--;
		if (dragCounter === 0) {
			isDragging = false;
		}
	}

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		if (e.dataTransfer) {
			e.dataTransfer.dropEffect = 'copy';
		}
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;
		dragCounter = 0;

		if (!e.dataTransfer?.files.length) return;

		const files = Array.from(e.dataTransfer.files).filter(
			(f) => f.type.startsWith('image/') || f.type.startsWith('video/')
		);

		if (files.length > 0) {
			ondrop(files);
		}
	}
</script>

<div
	class={cn(
		'relative rounded-2xl border-2 border-dashed transition-all duration-200',
		isDragging
			? 'border-status-planned bg-status-planned-muted scale-[1.01]'
			: 'border-border-subtle hover:border-border-strong hover:bg-surface-2/50',
		className
	)}
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	ondragover={handleDragOver}
	ondrop={handleDrop}
	role="region"
	aria-label="File drop zone"
>
	{#if children}
		{@render children()}
	{/if}

	{#if isDragging}
		<div
			class="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-status-planned/10 backdrop-blur-sm"
		>
			<div class="text-center">
				<p class="text-lg font-medium text-status-planned">Drop files here</p>
				<p class="mt-1 text-sm text-status-planned/70">Images and videos</p>
			</div>
		</div>
	{/if}
</div>
