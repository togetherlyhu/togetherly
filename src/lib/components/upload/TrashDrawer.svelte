<script lang="ts">
	import { Trash2, RotateCcw, X } from 'lucide-svelte';
	import Drawer from '$lib/components/ui/Drawer.svelte';
	import type { FileRecord } from '$lib/server/db/schema';

	let {
		open = $bindable(false)
	}: {
		open: boolean;
	} = $props();

	let trashedFiles = $state<FileRecord[]>([]);
	let loading = $state(false);

	async function loadTrashedFiles() {
		loading = true;
		try {
			const response = await fetch('/api/files/trash');
			if (response.ok) {
				const data = await response.json();
				trashedFiles = data.files;
			}
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (open) {
			loadTrashedFiles();
		}
	});

	async function handleRestore(fileId: string) {
		const response = await fetch(`/api/files/${fileId}`, {
			method: 'POST'
		});

		if (response.ok) {
			trashedFiles = trashedFiles.filter((f) => f.id !== fileId);
		}
	}

	async function handlePermanentDelete(fileId: string) {
		const response = await fetch(`/api/files/${fileId}?permanent=true`, {
			method: 'DELETE'
		});

		if (response.ok) {
			trashedFiles = trashedFiles.filter((f) => f.id !== fileId);
		}
	}

	function formatFileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function formatDeletedAt(date: Date | null): string {
		if (!date) return '';
		const d = new Date(date);
		const now = new Date();
		const diffMs = now.getTime() - d.getTime();
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

		if (diffDays === 0) return 'Ma';
		if (diffDays === 1) return 'Tegnap';
		if (diffDays < 7) return `${diffDays} napja`;
		return d.toLocaleDateString('hu-HU');
	}
</script>

<Drawer bind:open title="Kuka">
	<div class="flex flex-col gap-3">
		{#if loading}
			<div class="flex items-center justify-center py-8">
				<div class="h-6 w-6 animate-spin rounded-full border-2 border-blush-300 border-t-blush-600"></div>
			</div>
		{:else if trashedFiles.length === 0}
			<div class="flex flex-col items-center justify-center py-12 text-center">
				<div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2">
					<Trash2 class="h-5 w-5 text-ink-300" />
				</div>
				<p class="text-sm text-ink-500">A kuka üres</p>
				<p class="mt-1 text-xs text-ink-400">
					Törölt fájlok 30 napig maradnak itt
				</p>
			</div>
		{:else}
			<p class="text-xs text-ink-400">
				{trashedFiles.length} fájl a kukában. 30 nap után véglegesen törlődnek.
			</p>

			{#each trashedFiles as file (file.id)}
				<div class="trash-item">
					<div class="flex-1 min-w-0">
						<p class="truncate text-sm font-medium text-ink-700">{file.originalName}</p>
						<div class="mt-0.5 flex items-center gap-2 text-xs text-ink-400">
							<span>{formatFileSize(file.fileSize)}</span>
							<span>·</span>
							<span>{formatDeletedAt(file.deletedAt)}</span>
						</div>
					</div>
					<div class="flex items-center gap-1">
						<button
							type="button"
							class="restore-btn"
							onclick={() => handleRestore(file.id)}
							title="Visszaállítás"
						>
							<RotateCcw class="h-3.5 w-3.5" />
						</button>
						<button
							type="button"
							class="delete-btn"
							onclick={() => handlePermanentDelete(file.id)}
							title="Végleges törlés"
						>
							<X class="h-3.5 w-3.5" />
						</button>
					</div>
				</div>
			{/each}
		{/if}
	</div>
</Drawer>

<style>
	.trash-item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem;
		border-radius: 0.75rem;
		background: var(--color-mist-50);
		transition: background 0.15s;
	}

	.trash-item:hover {
		background: var(--color-mist-100);
	}

	.restore-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		border: none;
		background: transparent;
		color: var(--color-ink-400);
		cursor: pointer;
		transition: all 0.15s;
	}

	.restore-btn:hover {
		background: rgba(34, 197, 94, 0.1);
		color: #16a34a;
	}

	.delete-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		border: none;
		background: transparent;
		color: var(--color-ink-400);
		cursor: pointer;
		transition: all 0.15s;
	}

	.delete-btn:hover {
		background: rgba(239, 68, 68, 0.1);
		color: #ef4444;
	}
</style>
