<script lang="ts">
	import { Plus } from 'lucide-svelte';
	import Drawer from '$lib/components/ui/Drawer.svelte';
	import FileDropZone from './FileDropZone.svelte';
	import UploadItem from './UploadItem.svelte';
	import { uploadQueue, addToQueue, removeCompleted, uploadingCount } from '$lib/client/upload';

	let {
		open = $bindable(false),
		entityType = 'generic',
		entityId = undefined
	}: {
		open: boolean;
		entityType?: string;
		entityId?: string;
	} = $props();

	let fileInput: HTMLInputElement;

	function handleDrop(files: File[]) {
		for (const file of files) {
			addToQueue(file, entityType, entityId);
		}
	}

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		if (!input.files?.length) return;

		const files = Array.from(input.files);
		for (const file of files) {
			addToQueue(file, entityType, entityId);
		}

		input.value = '';
	}

	function triggerFileInput() {
		fileInput?.click();
	}

	const completedCount = $derived(
		$uploadQueue.filter((u) => u.status === 'completed').length
	);

	const totalCount = $derived($uploadQueue.length);
	const hasActiveUploads = $derived($uploadingCount > 0);
	const hasCompleted = $derived(completedCount > 0);
</script>

<input
	bind:this={fileInput}
	type="file"
	multiple
	accept="image/*,video/*"
	class="hidden"
	onchange={handleFileSelect}
/>

<Drawer bind:open title="Feltöltés">
	<div class="flex flex-col gap-4">
		<FileDropZone ondrop={handleDrop} class="min-h-[140px]">
			<button
				type="button"
				class="flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-0 bg-transparent p-6 text-center"
				onclick={triggerFileInput}
			>
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-blush-100">
					<Plus class="h-6 w-6 text-blush-500" />
				</div>
				<div>
					<p class="text-sm font-medium text-ink-700">
						Húzd ide a fájlokat vagy kattints a tallózáshoz
					</p>
					<p class="mt-1 text-xs text-ink-400">
						Képek (JPEG, PNG, HEIC) és videók (MP4, MOV)
					</p>
				</div>
			</button>
		</FileDropZone>

		{#if totalCount > 0}
			<div class="flex items-center justify-between">
				<span class="text-sm font-medium text-ink-700">
					{#if hasActiveUploads}
						Feltöltés... ({completedCount}/{totalCount})
					{:else}
						{completedCount}/{totalCount} fájl
					{/if}
				</span>
				{#if hasCompleted}
					<button
						type="button"
						class="text-xs font-medium text-blush-500 hover:text-blush-600"
						onclick={removeCompleted}
					>
						Befejezettek törlése
					</button>
				{/if}
			</div>

			<div class="flex flex-col gap-1">
				{#each $uploadQueue as item (item.id)}
					<UploadItem {item} />
				{/each}
			</div>
		{/if}
	</div>
</Drawer>
