<script lang="ts">
	import { Plus } from 'lucide-svelte';
	import Drawer from '$lib/components/ui/Drawer.svelte';
	import FileDropZone from './FileDropZone.svelte';
	import UploadItem from './UploadItem.svelte';
	import {
		uploadQueue,
		addToQueue,
		removeCompleted,
		uploadingCount,
		retryAllFailed,
		cancelAllActive
	} from '$lib/client/upload';
	import { cn } from '$lib/utils/cn';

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

	const completedCount = $derived($uploadQueue.filter((u) => u.status === 'completed').length);

	const activeSpeed = $derived(
		$uploadQueue
			.filter((u) => u.status === 'uploading')
			.reduce((sum, u) => sum + (u.speed ?? 0), 0)
	);

	function formatSpeed(bytesPerSec: number): string {
		if (bytesPerSec <= 0) return '';
		if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(0)} KB/s`;
		return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
	}

	const totalCount = $derived($uploadQueue.length);
	const hasActiveUploads = $derived($uploadingCount > 0);
	const hasCompleted = $derived(completedCount > 0);
	const aggregateProgress = $derived(
		totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
	);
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
		<FileDropZone ondrop={handleDrop} class="min-h-[120px]">
			<button
				type="button"
				class="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-0 bg-transparent p-6 text-center"
				onclick={triggerFileInput}
			>
				<div
					class="flex h-12 w-12 items-center justify-center rounded-full bg-status-planned-muted"
				>
					<Plus class="h-6 w-6 text-status-planned" />
				</div>
				<div>
					<p class="text-sm font-medium text-text-primary">
						Húzd ide a fájlokat vagy kattints a tallózáshoz
					</p>
					<p class="mt-1 text-xs text-text-muted">Képek (JPEG, PNG, HEIC) és videók (MP4, MOV)</p>
				</div>
			</button>
		</FileDropZone>

		{#if totalCount > 0}
			<div class="flex items-center justify-between">
				<span class="whitespace-nowrap text-sm font-medium text-text-primary">
					{#if hasActiveUploads}
						Feltöltés... ({completedCount}/{totalCount})
						{#if activeSpeed > 0}
							<span class="ml-2 text-xs font-normal text-text-muted">{formatSpeed(activeSpeed)}</span>
						{/if}
					{:else}
						{completedCount}/{totalCount} fájl
					{/if}
				</span>
				<div class="flex items-center gap-2">
					{#if hasCompleted}
						<button
							type="button"
							class="text-xs font-medium text-status-planned hover:text-status-idea"
							onclick={removeCompleted}
						>
							Befejezettek törlése
						</button>
					{/if}
					{#if $uploadQueue.some((u) => u.status === 'failed')}
						<button
							type="button"
							class="text-xs font-medium text-status-cancelled hover:text-status-cancelled/80"
							onclick={retryAllFailed}
						>
							Összes újra
						</button>
					{/if}
					{#if hasActiveUploads}
						<button
							type="button"
							class="text-xs font-medium text-text-muted hover:text-text-primary"
							onclick={cancelAllActive}
						>
							Összes megszakítása
						</button>
					{/if}
				</div>
			</div>

			{#if hasActiveUploads}
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
					<div
						class="h-full rounded-full bg-gradient-to-r from-status-planned to-status-idea transition-all duration-300 ease-out"
						style:width="{aggregateProgress}%"
					></div>
				</div>
			{/if}

			<div class="flex flex-col gap-1">
				{#each $uploadQueue as item (item.id)}
					<UploadItem {item} />
				{/each}
			</div>
		{/if}
	</div>
</Drawer>
