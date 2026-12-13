<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import FileDropZone from '$lib/components/upload/FileDropZone.svelte';
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import Lightbox from '$lib/components/ui/Lightbox.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import { addToQueue, uploadQueue, cancelUpload } from '$lib/client/upload';
	import { toastStore } from '$lib/stores/toast.svelte';
	import {
		ArrowLeft,
		Heart,
		Plus,
		X,
		Image as ImageIcon,
		Trash2,
		Video,
		Maximize2,
		ChevronLeft,
		ChevronRight
	} from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	// svelte-ignore state_referenced_locally
	let rating = $state(data.memory.rating ?? 0);
	let hoverRating = $state(0);
	// svelte-ignore state_referenced_locally
	let favoriteMoment = $state(data.memory.favoriteMoment ?? '');
	// svelte-ignore state_referenced_locally
	let notes = $state(data.memory.notes ?? '');
	let submitting = $state(false);

	let pendingFiles = $state<File[]>([]);
	let pendingPreviews = $state<string[]>([]);
	let uploadIds = $state<string[]>([]);
	let readyFileIds = $state<string[]>([]);
	let showDeletePhotoDialog = $state(false);
	let photoToDelete = $state<string | null>(null);
	// svelte-ignore state_referenced_locally
	let orderedPhotos = $state([...data.photos]);
	let lightboxOpen = $state(false);
	let lightboxIndex = $state(0);
	let fileInput: HTMLInputElement;

	function handleDrop(droppedFiles: File[]) {
		for (const file of droppedFiles) {
			if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
				const id = addToQueue(file, 'memory', data.dateId);
				uploadIds = [...uploadIds, id];
				pendingFiles = [...pendingFiles, file];
				if (file.type.startsWith('image/')) {
					pendingPreviews = [...pendingPreviews, URL.createObjectURL(file)];
				} else {
					pendingPreviews = [...pendingPreviews, ''];
				}
			}
		}
	}

	function handleFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		if (!input.files?.length) return;
		for (const file of Array.from(input.files)) {
			if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
				const id = addToQueue(file, 'memory', data.dateId);
				uploadIds = [...uploadIds, id];
				pendingFiles = [...pendingFiles, file];
				if (file.type.startsWith('image/')) {
					pendingPreviews = [...pendingPreviews, URL.createObjectURL(file)];
				} else {
					pendingPreviews = [...pendingPreviews, ''];
				}
			}
		}
		input.value = '';
	}

	function removePendingFile(index: number) {
		if (pendingPreviews[index]) URL.revokeObjectURL(pendingPreviews[index]);
		const id = uploadIds[index];
		if (id) {
			const u = $uploadQueue.find((x) => x.id === id);
			if (u?.fileId) {
				readyFileIds = readyFileIds.filter((fid) => fid !== u.fileId);
			}
			cancelUpload(id);
		}
		pendingFiles = pendingFiles.filter((_, i) => i !== index);
		pendingPreviews = pendingPreviews.filter((_, i) => i !== index);
		uploadIds = uploadIds.filter((_, i) => i !== index);
	}

	$effect(() => {
		for (const id of uploadIds) {
			const u = $uploadQueue.find((x) => x.id === id);
			if (u?.status === 'completed' && u.fileId && !readyFileIds.includes(u.fileId)) {
				readyFileIds = [...readyFileIds, u.fileId];
			}
		}
	});

	const uploadsActive = $derived(
		uploadIds.some((id) => {
			const u = $uploadQueue.find((x) => x.id === id);
			return !!u && u.status !== 'completed' && u.status !== 'cancelled';
		})
	);
	async function deletePhoto(photoId: string) {
		try {
			const formData = new FormData();
			formData.append('photoId', photoId);
			const res = await fetch('?/deletePhoto', { method: 'POST', body: formData });
			if (!res.ok) throw new Error('delete failed');
			orderedPhotos = orderedPhotos.filter((p) => p.id !== photoId);
			toastStore.push('Fotó törölve.', { variant: 'success' });
		} catch {
			toastStore.push('Nem sikerült törölni a fotót.', { variant: 'error' });
		}
	}

	function movePhoto(index: number, dir: -1 | 1) {
		const newIndex = index + dir;
		if (newIndex < 0 || newIndex >= orderedPhotos.length) return;
		const arr = [...orderedPhotos];
		[arr[index], arr[newIndex]] = [arr[newIndex], arr[index]];
		orderedPhotos = arr;
	}

	function movePending(index: number, dir: -1 | 1) {
		const newIndex = index + dir;
		if (newIndex < 0 || newIndex >= pendingFiles.length) return;
		const files = [...pendingFiles];
		const previews = [...pendingPreviews];
		const ids = [...uploadIds];
		[files[index], files[newIndex]] = [files[newIndex], files[index]];
		[previews[index], previews[newIndex]] = [previews[newIndex], previews[index]];
		[ids[index], ids[newIndex]] = [ids[newIndex], ids[index]];
		pendingFiles = files;
		pendingPreviews = previews;
		uploadIds = ids;
	}

	const lightboxItems = $derived([
		...orderedPhotos
			.filter((p) => p.fileId)
			.map((p) => ({
				id: p.fileId as string,
				url: p.storageUrl,
				name: p.originalName ?? p.alt ?? 'fájl',
				mimeType: p.mimeType ?? 'image/*'
			})),
		...uploadIds
			.map((id, i) => {
				const u = $uploadQueue.find((x) => x.id === id);
				if (!u?.fileId) return null;
				return {
					id: u.fileId,
					url: pendingPreviews[i] || `/api/files/${u.fileId}/url?variant=original`,
					name: u.fileName,
					mimeType: u.fileType
				};
			})
			.filter((x): x is NonNullable<typeof x> => x !== null)
	]);

	function openLightbox(id: string) {
		const idx = lightboxItems.findIndex((it) => it.id === id);
		if (idx >= 0) {
			lightboxIndex = idx;
			lightboxOpen = true;
		}
	}
</script>

<svelte:head>
	<title>Emlék szerkesztése — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart count={4} mode="ambient" />

	<div class="container">
		<header class="header">
			<a href="/dashboard/dates/{data.dateId}" class="back-link">
				<ArrowLeft class="h-5 w-5" />
				Vissza a randihoz
			</a>
		</header>

		<div class="title-section">
			<span
				class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-linear-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
			>
				<Heart class="h-8 w-8" strokeWidth={2} />
			</span>
			<h1 class="title">Emlék szerkesztése</h1>
			<p class="subtitle">{data.dateTitle ?? 'Randi'}</p>
		</div>

		<form
			method="POST"
			action="?/update"
			use:enhance={() => {
				submitting = true;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült frissíteni az emléket.'
						);
					} else if (result.type === 'success') {
						toastStore.success('Az emlék frissítve.');
					}
					await update();
				};
			}}
		>
			<div class="card-stack">
				<AnimatedCard>
					<div class="form-group">
						<!-- svelte-ignore a11y_label_has_associated_control -->
						<label class="label">Milyen volt?</label>
						<div class="rating-stars">
							{#each Array(5) as _, i (i)}
								<button
									type="button"
									class="star"
									class:filled={i < (hoverRating || rating)}
									onmouseenter={() => (hoverRating = i + 1)}
									onmouseleave={() => (hoverRating = 0)}
									onclick={() => (rating = i + 1)}
								>
									★
								</button>
							{/each}
							{#if rating}
								<span class="rating-label">{rating}/5</span>
							{/if}
						</div>
						<input type="hidden" name="rating" value={rating} />
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="favoriteMoment" class="label">Kedvenc pillanat *</label>
						<input
							type="text"
							id="favoriteMoment"
							name="favoriteMoment"
							bind:value={favoriteMoment}
							class="input"
							placeholder="pl. Amikor a naplementét néztük együtt"
							required
						/>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<label for="notes" class="label">Megjegyzés (opcionális)</label>
						<textarea
							id="notes"
							name="notes"
							bind:value={notes}
							rows={4}
							class="input textarea"
							placeholder="Meséld el, mi történt..."></textarea>
					</div>
				</AnimatedCard>

				<AnimatedCard>
					<div class="form-group">
						<!-- svelte-ignore a11y_label_has_associated_control -->
						<label class="label">Fotók</label>

						<div class="photos-grid">
							{#each orderedPhotos as photo, idx (photo.id)}
								<div class="photo-item group">
									<button
										type="button"
										class="photo-open"
										onclick={() => photo.fileId && openLightbox(photo.fileId)}
										aria-label="Megnyitás nagyban"
									>
										{#if photo.fileId}
											<ImagePreview
												fileId={photo.fileId}
												alt={photo.alt ?? ''}
												variant={photo.mimeType?.startsWith('video/') ? 'thumbnail' : 'small'}
												class="photo-preview"
											/>
											{#if photo.mimeType?.startsWith('video/')}
												<div class="video-badge">
													<Video class="h-3.5 w-3.5 text-white" />
												</div>
											{/if}
										{:else}
											<div class="photo-placeholder">
												<ImageIcon class="h-5 w-5" />
											</div>
										{/if}
										<div class="open-overlay"><Maximize2 class="h-4 w-4 text-white" /></div>
									</button>
									<div class="photo-actions">
										<button
											type="button"
											class="reorder-btn"
											onclick={() => movePhoto(idx, -1)}
											disabled={idx === 0}
											aria-label="Balra">‹</button
										>
										<button
											type="button"
											class="reorder-btn"
											onclick={() => movePhoto(idx, 1)}
											disabled={idx === orderedPhotos.length - 1}
											aria-label="Jobbra">›</button
										>
									</div>
									<button
										type="button"
										class="photo-delete-btn photo-delete-form"
										title="Fotó törlése"
										onclick={() => {
											photoToDelete = photo.id;
											showDeletePhotoDialog = true;
										}}
									>
										<Trash2 class="h-3 w-3" />
									</button>
								</div>
							{/each}

							{#each pendingPreviews as preview, i (i)}
								<div class="photo-item group">
									<button
										type="button"
										class="photo-open"
										onclick={() => {
											const u = $uploadQueue.find((x) => x.id === uploadIds[i]);
											if (u?.fileId) openLightbox(u.fileId);
										}}
										aria-label="Megnyitás nagyban"
									>
										{#if pendingFiles[i]?.type?.startsWith('video/')}
											<div class="video-thumb">
												<Video class="h-6 w-6" />
											</div>
										{:else if preview}
											<img src={preview} alt="Előnézet" class="preview-img" />
										{:else}
											<div class="preview-video">
												<ImageIcon class="h-5 w-5" />
											</div>
										{/if}
										<div class="open-overlay"><Maximize2 class="h-4 w-4 text-white" /></div>
									</button>
									<div class="photo-actions">
										<button
											type="button"
											class="reorder-btn"
											onclick={() => movePending(i, -1)}
											disabled={i === 0}
											aria-label="Balra">‹</button
										>
										<button
											type="button"
											class="reorder-btn"
											onclick={() => movePending(i, 1)}
											disabled={i === pendingPreviews.length - 1}
											aria-label="Jobbra">›</button
										>
									</div>
									<button type="button" class="preview-remove" onclick={() => removePendingFile(i)}>
										<X class="h-3 w-3" />
									</button>
								</div>
							{/each}
						</div>

						<input
							type="hidden"
							name="photoOrder"
							value={orderedPhotos.map((p) => p.id).join(',')}
						/>

						<input
							bind:this={fileInput}
							type="file"
							multiple
							accept="image/*,video/*"
							class="hidden"
							onchange={handleFileSelect}
						/>

						<!-- merged into photos-grid above -->

						<FileDropZone ondrop={handleDrop}>
							<button type="button" class="dropzone-btn" onclick={() => fileInput?.click()}>
								<Plus class="h-5 w-5" />
								<span>Új fotó hozzáadása</span>
							</button>
						</FileDropZone>

						{#each readyFileIds as fileId (fileId)}
							<input type="hidden" name="fileIds" value={fileId} />
						{/each}
					</div>
				</AnimatedCard>
			</div>

			<div class="actions">
				<AnimatedButton
					type="submit"
					variant="primary"
					loading={submitting}
					disabled={uploadsActive}
				>
					{uploadsActive ? 'Feltöltés folyamatban...' : 'Mentés'}
				</AnimatedButton>
				<AnimatedButton href="/dashboard/dates/{data.dateId}" variant="secondary">
					Mégsem
				</AnimatedButton>
			</div>
		</form>

		<Dialog
			open={showDeletePhotoDialog}
			title="Fotó törlése"
			description="Biztosan törölni szeretnéd ezt a fotót? Ez a művelet nem vonható vissza."
			onClose={() => {
				showDeletePhotoDialog = false;
				photoToDelete = null;
			}}
		>
			<div class="flex gap-3">
				<AnimatedButton
					variant="secondary"
					onclick={() => {
						showDeletePhotoDialog = false;
						photoToDelete = null;
					}}
					fullWidth
				>
					Mégsem
				</AnimatedButton>
				<AnimatedButton
					variant="primary"
					onclick={async () => {
						if (photoToDelete) await deletePhoto(photoToDelete);
						showDeletePhotoDialog = false;
						photoToDelete = null;
					}}
					fullWidth
				>
					Törlés
				</AnimatedButton>
			</div>
		</Dialog>

		<Lightbox
			items={lightboxItems}
			bind:index={lightboxIndex}
			open={lightboxOpen}
			onClose={() => (lightboxOpen = false)}
		/>
	</div>
</div>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 2rem 1rem 5rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 500px;
		margin: 0 auto;
	}

	.header {
		margin-bottom: 1.5rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 0.9rem;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--text-primary);
	}

	.title-section {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.title {
		font-family: 'Lora', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0.75rem 0 0.25rem;
	}

	.subtitle {
		font-size: 1rem;
		color: var(--text-secondary);
		margin: 0;
	}

	.form-group {
		margin-bottom: 0.5rem;
	}

	.label {
		display: block;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: 0.5rem;
	}

	.input {
		width: 100%;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		font-size: 1rem;
		background: var(--surface);
		color: var(--text-primary);
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
		box-sizing: border-box;
	}

	.input:focus {
		outline: none;
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.2);
	}

	.textarea {
		resize: vertical;
		min-height: 100px;
	}

	.rating-stars {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.star {
		font-size: 2rem;
		color: var(--text-muted);
		cursor: pointer;
		transition:
			color 0.15s,
			transform 0.15s;
		background: none;
		border: none;
		padding: 0;
		line-height: 1;
	}

	.star:hover {
		transform: scale(1.1);
	}

	.star.filled {
		color: #f59e0b;
	}

	.rating-label {
		font-size: 0.9rem;
		color: var(--text-secondary);
		margin-left: 0.5rem;
	}

	.card-stack {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.actions {
		display: flex;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	.actions > :global(*) {
		flex: 1;
	}

	.hidden {
		display: none;
	}

	.photos-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.photo-item {
		position: relative;
		aspect-ratio: 1;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	:global(.photo-preview) {
		width: 100%;
		height: 100%;
	}

	.photo-placeholder {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-secondary, #f1f5f9);
		color: var(--text-muted, #94a3b8);
	}

	.photo-delete-form {
		position: absolute;
		top: 4px;
		right: 4px;
	}

	.photo-open {
		display: block;
		width: 100%;
		height: 100%;
		border: none;
		background: none;
		padding: 0;
		cursor: pointer;
	}

	.open-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(0, 0, 0, 0.25);
		opacity: 0;
		transition: opacity 0.15s;
		pointer-events: none;
	}

	.photo-item:hover .open-overlay {
		opacity: 1;
	}

	.photo-actions {
		position: absolute;
		bottom: 4px;
		left: 4px;
		display: flex;
		gap: 2px;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.photo-item:hover .photo-actions {
		opacity: 1;
	}

	.reorder-btn {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: none;
		background: rgba(0, 0, 0, 0.5);
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		font-size: 0.75rem;
		line-height: 1;
	}

	.reorder-btn:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.video-thumb {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		background: var(--surface-2);
		color: var(--text-muted);
	}

	.video-badge {
		position: absolute;
		bottom: 6px;
		left: 6px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.6);
		pointer-events: none;
	}

	.photo-delete-btn {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: none;
		background: rgba(239, 68, 68, 0.8);
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		opacity: 0;
		transition: opacity 0.15s;
	}

	.photo-item:hover .photo-delete-btn {
		opacity: 1;
	}

	.preview-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.preview-video {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-secondary, #f1f5f9);
		color: var(--text-muted, #94a3b8);
	}

	.preview-remove {
		position: absolute;
		top: 4px;
		right: 4px;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: none;
		background: rgba(0, 0, 0, 0.5);
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition: background 0.15s;
	}

	.preview-remove:hover {
		background: rgba(239, 68, 68, 0.8);
	}

	.dropzone-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.75rem;
		border: 2px dashed var(--border);
		border-radius: 0.75rem;
		background: transparent;
		color: var(--text-secondary);
		font-size: 0.85rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.dropzone-btn:hover {
		border-color: var(--accent);
		color: var(--accent);
		background: var(--accent-muted, rgba(232, 135, 158, 0.05));
	}
</style>
