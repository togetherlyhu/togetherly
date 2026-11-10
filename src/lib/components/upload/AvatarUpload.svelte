<script lang="ts">
	import { Camera, X } from 'lucide-svelte';

	let {
		fileId = null,
		onupload,
		onremove = undefined
	}: {
		fileId?: string | null;
		onupload: (file: File) => void;
		onremove?: () => void;
	} = $props();

	let fileInput: HTMLInputElement;
	let previewUrl = $state<string | null>(null);
	let isDragging = $state(false);
	let removed = $state(false);

	async function fetchPreviewUrl(fid: string) {
		try {
			const res = await fetch(`/api/files/${fid}/url?variant=medium`);
			if (res.ok) {
				const data = await res.json();
				previewUrl = data.url;
			}
		} catch {
			previewUrl = null;
		}
	}

	$effect(() => {
		if (fileId && !removed) {
			fetchPreviewUrl(fileId);
		} else if (!fileId) {
			previewUrl = null;
		}
	});

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		processFile(file);
		input.value = '';
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragging = false;

		const file = e.dataTransfer?.files[0];
		if (file && file.type.startsWith('image/')) {
			processFile(file);
		}
	}

	function processFile(file: File) {
		if (!file.type.startsWith('image/')) return;

		const url = URL.createObjectURL(file);
		previewUrl = url;
		removed = false;
		onupload(file);
	}

	function removePreview() {
		previewUrl = null;
		removed = true;
		if (fileInput) fileInput.value = '';
		onremove?.();
	}
</script>

<input
	bind:this={fileInput}
	type="file"
	accept="image/*"
	class="hidden"
	onchange={handleFileSelect}
/>

<div class="avatar-container">
	<div
		class="avatar-wrapper"
		ondragover={(e) => {
			e.preventDefault();
			isDragging = true;
		}}
		ondragleave={() => {
			isDragging = false;
		}}
		ondrop={handleDrop}
		role="button"
		tabindex="0"
		onclick={() => fileInput?.click()}
		onkeydown={(e) => e.key === 'Enter' && fileInput?.click()}
	>
		{#if previewUrl}
			<img src={previewUrl} alt="Profilkép" class="avatar-image" />
			<div class="avatar-overlay">
				<Camera class="h-5 w-5 text-white" />
			</div>
		{:else}
			<div class="avatar-placeholder" class:dragging={isDragging}>
				<Camera class="h-6 w-6 text-ink-300" />
				<span class="text-xs text-ink-400">Profilkép</span>
			</div>
		{/if}
	</div>
	{#if previewUrl}
		<button
			type="button"
			class="remove-btn"
			onclick={(e) => {
				e.stopPropagation();
				removePreview();
			}}
			title="Eltávolítás"
		>
			<X class="h-3 w-3" />
		</button>
	{/if}
</div>

<style>
	.avatar-container {
		position: relative;
		width: 96px;
		height: 96px;
	}

	.avatar-wrapper {
		position: relative;
		width: 96px;
		height: 96px;
		border-radius: 50%;
		overflow: hidden;
		cursor: pointer;
		transition: transform 0.2s;
	}

	.avatar-wrapper:hover {
		transform: scale(1.03);
	}

	.avatar-image {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.avatar-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.35);
		opacity: 0;
		transition: opacity 0.2s;
		pointer-events: none;
	}

	.avatar-wrapper:hover .avatar-overlay {
		opacity: 1;
	}

	.avatar-placeholder {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: var(--color-mist-100);
		border: 2px dashed var(--color-mist-200);
		transition: all 0.2s;
	}

	.avatar-placeholder.dragging {
		border-color: var(--color-blush-400);
		background: var(--color-blush-50);
	}

	.remove-btn {
		position: absolute;
		top: -4px;
		right: -4px;
		z-index: 10;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: 2px solid white;
		background: rgba(255, 255, 255, 0.9);
		color: var(--color-ink-500);
		cursor: pointer;
		transition: all 0.15s;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
	}

	.remove-btn:hover {
		background: white;
		color: #ef4444;
	}
</style>
