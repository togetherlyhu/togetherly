<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import FileDropZone from '$lib/components/upload/FileDropZone.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { addToQueue, uploadQueue, cancelUpload } from '$lib/client/upload';
	import { ArrowLeft, Heart, Plus, X, Image as ImageIcon } from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let rating = $state(0);
	let hoverRating = $state(0);
	let favoriteMoment = $state('');
	let notes = $state('');
	let submitting = $state(false);

	let pendingFiles = $state<File[]>([]);
	let pendingPreviews = $state<string[]>([]);
	let uploadIds = $state<string[]>([]);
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

	let readyFileIds = $state<string[]>([]);

	$effect(() => {
		for (const id of uploadIds) {
			const u = $uploadQueue.find((x) => x.id === id);
			if (u?.status === 'completed' && u.fileId && !readyFileIds.includes(u.fileId)) {
				readyFileIds = [...readyFileIds, u.fileId];
			}
		}
	});

	const completedFileIds = $derived(readyFileIds);
	const uploadsActive = $derived(
		uploadIds.some((id) => {
			const u = $uploadQueue.find((x) => x.id === id);
			// Once an upload is removed from the queue (processed) it is no longer active.
			return !!u && u.status !== 'completed' && u.status !== 'cancelled';
		})
	);
</script>

<svelte:head>
	<title>Emlék hozzáadása — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart count={4} mode="ambient" />

	<div class="container">
		<Breadcrumb
			items={[{ label: 'Kezelőpult', href: '/dashboard' }, { label: 'Emlék hozzáadása' }]}
		/>
		<PageHeader title="Emlék hozzáadása" subtitle={data.dateTitle ?? 'Randi'} />

		<form
			method="POST"
			action="?/submit"
			use:enhance={() => {
				submitting = true;
				return async ({ result, update }) => {
					submitting = false;
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült elmenteni az emléket.'
						);
					} else if (result.type === 'success') {
						toastStore.success('Az emlék elmentve.');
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
						<label class="label">Fotók (opcionális)</label>
						<input
							bind:this={fileInput}
							type="file"
							multiple
							accept="image/*,video/*"
							class="hidden"
							onchange={handleFileSelect}
						/>

						{#if pendingPreviews.length > 0}
							<div class="preview-grid">
								{#each pendingPreviews as preview, i (i)}
									<div class="preview-item">
										{#if preview}
											<img src={preview} alt="Előnézet" class="preview-img" />
										{:else}
											<div class="preview-video">
												<ImageIcon class="h-5 w-5" />
											</div>
										{/if}
										<button
											type="button"
											class="preview-remove"
											onclick={() => removePendingFile(i)}
										>
											<X class="h-3 w-3" />
										</button>
									</div>
								{/each}
							</div>
						{/if}

						<FileDropZone ondrop={handleDrop}>
							<button type="button" class="dropzone-btn" onclick={() => fileInput?.click()}>
								<Plus class="h-5 w-5" />
								<span>Fotó hozzáadása</span>
							</button>
						</FileDropZone>

						{#each completedFileIds as fileId (fileId)}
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
					{uploadsActive ? 'Feltöltés folyamatban...' : 'Mentés ♥'}
				</AnimatedButton>
				<AnimatedButton href="/dashboard/dates/{data.dateId}" variant="secondary">
					Mégsem
				</AnimatedButton>
			</div>
		</form>
	</div>
</div>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 4rem 1rem 6rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 500px;
		margin: 0 auto;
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

	.preview-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.preview-item {
		position: relative;
		aspect-ratio: 1;
		border-radius: 0.5rem;
		overflow: hidden;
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
