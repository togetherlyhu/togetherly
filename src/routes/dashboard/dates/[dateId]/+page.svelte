<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import StatusBadge from '$lib/components/ui/StatusBadge.svelte';
	import Timeline from '$lib/components/ui/Timeline.svelte';
	import Section from '$lib/components/ui/Section.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import Lightbox from '$lib/components/ui/Lightbox.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { toastStore } from '$lib/stores/toast.svelte';
	import {
		ArrowLeft,
		Calendar,
		Euro,
		MapPin,
		UtensilsCrossed,
		Shirt,
		Sparkles,
		MessageCircle,
		CheckCircle2,
		XCircle,
		Lightbulb,
		Timer,
		Pencil,
		Trash2,
		Image as ImageIcon,
		BookHeart,
		Video,
		Maximize2
	} from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> =
		{
			idea: { label: 'Ötlet', color: 'bg-status-idea-muted text-status-idea', icon: Lightbulb },
			planned: {
				label: 'Tervezve',
				color: 'bg-status-planned-muted text-status-planned',
				icon: Calendar
			},
			completed: {
				label: 'Megvalósítva',
				color: 'bg-status-completed-muted text-status-completed',
				icon: CheckCircle2
			},
			cancelled: {
				label: 'Lemondva',
				color: 'bg-status-cancelled-muted text-status-cancelled',
				icon: XCircle
			}
		};

	let updating = $state(false);
	let showDeleteDialog = $state(false);
	let lightboxOpen = $state(false);
	let lightboxIndex = $state(0);
	let showMemoryDeleteDialog = $state(false);
	let deleting = $state(false);
	let memoryToDelete = $state<string | null>(null);

	const statusLabels: Record<string, string> = {
		idea: 'Ötlet',
		planned: 'Tervezve',
		completed: 'Megvalósítva',
		cancelled: 'Lemondva'
	};

	const allPhotos = $derived(
		data.memories.flatMap((m) =>
			(m.photos ?? []).map((p: any) => ({
				id: p.id,
				fileId: p.fileId,
				storageUrl: p.storageUrl,
				alt: p.alt,
				mimeType: p.mimeType ?? 'image/*',
				originalName: p.originalName ?? p.alt ?? 'fájl'
			}))
		)
	);

	const lightboxItems = $derived(
		allPhotos
			.filter((p) => p.fileId)
			.map((p) => ({
				id: p.fileId as string,
				url: p.storageUrl,
				name: p.originalName,
				mimeType: p.mimeType
			}))
	);

	function openLightbox(fileId: string) {
		const idx = lightboxItems.findIndex((it) => it.id === fileId);
		if (idx >= 0) {
			lightboxIndex = idx;
			lightboxOpen = true;
		}
	}

	onMount(() => {
		consumeToast();
	});
</script>

<svelte:head>
	<title>{data.date.title ?? 'Randi'} — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart count={4} mode="ambient" />

	<div class="container">
		<Breadcrumb
			items={[
				{ label: 'Kezelőpult', href: '/dashboard' },
				{ label: 'Randik', href: '/dashboard' },
				{ label: data.date.title ?? 'Randi' }
			]}
		/>
		<PageHeader
			title={data.date.title ?? 'Randi'}
			subtitle={`Létrehozta: ${data.date.creatorName}`}
			backHref="/dashboard"
		>
			{#snippet actions()}
				<StatusBadge status={data.date.status} />
			{/snippet}
		</PageHeader>

		<div class="status-bar">
			{#each Object.entries(statusConfig) as [status, config] (status)}
				<form
					method="POST"
					action="?/updateStatus"
					use:enhance={() => {
						updating = true;
						return async ({ result, update }) => {
							updating = false;
							if (result.type === 'failure') {
								toastStore.error(
									typeof result.data?.error === 'string'
										? result.data.error
										: 'Nem sikerült frissíteni a státuszt.'
								);
							} else if (result.type === 'success') {
								toastStore.success(`Státusz frissítve: ${statusLabels[status] ?? status}`);
							}
							await update();
						};
					}}
				>
					<input type="hidden" name="status" value={status} />
					<button
						type="submit"
						class="status-button {config.color} {data.date.status === status
							? 'ring-2 ring-offset-2 ring-blush-400'
							: ''}"
						disabled={updating}
					>
						<config.icon class="h-4 w-4" />
						{config.label}
					</button>
				</form>
			{/each}
		</div>

		<div class="details-grid">
			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-blush-100 text-blush-700">
						<Calendar class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Dátum és idő</p>
						<p class="detail-value">{data.date.dateLabel}</p>
						<p class="detail-sub">{data.date.timeLabel}</p>
					</div>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-amber-100 text-amber-700">
						<Euro class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Költségvetés</p>
						<p class="detail-value">{data.date.budgetLabel}</p>
					</div>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-green-100 text-green-700">
						<MapPin class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Helyszín</p>
						<p class="detail-value">{data.date.indoorOutdoorLabel}</p>
						<p class="detail-sub">{data.date.weatherLabel}</p>
						<p class="detail-sub">{data.date.travelDistanceLabel}</p>
					</div>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-orange-100 text-orange-700">
						<UtensilsCrossed class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Étel</p>
						<p class="detail-value">{data.date.foodLabel}</p>
					</div>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-indigo-100 text-indigo-700">
						<Shirt class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Öltözék</p>
						<p class="detail-value">{data.date.dressCodeLabel}</p>
					</div>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="detail-item">
					<div class="detail-icon bg-pink-100 text-pink-700">
						<Sparkles class="h-5 w-5" />
					</div>
					<div>
						<p class="detail-label">Meglepetés</p>
						<p class="detail-value">{data.date.surpriseLevelLabel}</p>
					</div>
				</div>
			</AnimatedCard>
		</div>

		{#if data.date.notes}
			<AnimatedCard>
				<div class="notes-section">
					<div class="flex items-center gap-2 mb-2">
						<MessageCircle class="h-5 w-5 text-blush-500" />
						<h3 class="font-serif text-lg text-ink-900">Megjegyzés</h3>
					</div>
					<p class="notes-text">{data.date.notes}</p>
				</div>
			</AnimatedCard>
		{/if}

		{#if data.date.icsContent}
			<div class="actions">
				<AnimatedButton href="/api/calendar/{data.date.id}" variant="secondary" size="sm">
					<Timer class="h-4 w-4" />
					Naptárba mentés (.ics)
				</AnimatedButton>
			</div>
		{/if}

		<div class="date-actions">
			<AnimatedButton href="/dashboard/dates/{data.date.id}/edit" variant="secondary" size="sm">
				<Pencil class="h-4 w-4" />
				Szerkesztés
			</AnimatedButton>
			<AnimatedButton variant="danger" size="sm" onclick={() => (showDeleteDialog = true)}>
				<Trash2 class="h-4 w-4" />
				Törlés
			</AnimatedButton>
		</div>

		{#if data.memories.length > 0}
			{#each data.memories as memory (memory.id)}
				<div class="mb-4">
					<AnimatedCard>
						<div class="memory-section">
							<div class="memory-header">
								<h3 class="font-serif text-xl text-ink-900">Emlék</h3>
								<div class="memory-actions">
									<a
										href="/dashboard/dates/{data.date.id}/memory/{memory.id}"
										class="memory-action-btn"
										aria-label="Emlék szerkesztése"
									>
										<svg
											class="h-4 w-4"
											xmlns="http://www.w3.org/2000/svg"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
											><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path
												d="m15 5 4 4"
											/></svg
										>
									</a>
									<form method="POST" action="?/deleteMemory" use:enhance>
										<input type="hidden" name="memoryId" value={memory.id} />
										<button
											type="submit"
											class="memory-action-btn text-red-400 hover:text-red-600"
											aria-label="Emlék törlése"
											onclick={(e) => {
												e.preventDefault();
												memoryToDelete = memory.id;
												showMemoryDeleteDialog = true;
											}}
										>
											<svg
												class="h-4 w-4"
												xmlns="http://www.w3.org/2000/svg"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												stroke-width="2"
												stroke-linecap="round"
												stroke-linejoin="round"
												><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path
													d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
												/></svg
											>
										</button>
									</form>
								</div>
							</div>
							{#if memory.rating}
								<div class="rating">
									{#each Array(5) as _, i (i)}
										<span class="star {i < (memory.rating ?? 0) ? 'filled' : ''}">★</span>
									{/each}
									<span class="rating-text">{memory.rating}/5</span>
								</div>
							{/if}
							{#if memory.favoriteMoment}
								<p class="memory-detail">
									<strong>Kedvenc pillanat:</strong>
									{memory.favoriteMoment}
								</p>
							{/if}
							{#if memory.notes}
								<p class="memory-detail">{memory.notes}</p>
							{/if}
							{#if memory.photos && memory.photos.length > 0}
								<div class="memory-photos">
									{#each memory.photos as photo (photo.id)}
										{#if photo.fileId}
											<button
												type="button"
												class="memory-photo-btn"
												onclick={() => photo.fileId && openLightbox(photo.fileId)}
												aria-label="Megnyitás nagyban"
											>
												{#if photo.mimeType?.startsWith('video/')}
													<div class="video-thumb">
														<ImagePreview
															fileId={photo.fileId}
															alt={photo.alt ?? ''}
															variant="thumbnail"
															class="memory-photo"
														/>
														<div class="video-badge">
															<Video class="h-3.5 w-3.5 text-white" />
														</div>
													</div>
												{:else}
													<ImagePreview
														fileId={photo.fileId}
														alt={photo.alt ?? ''}
														variant="small"
														class="memory-photo"
													/>
												{/if}
												<div class="open-overlay"><Maximize2 class="h-4 w-4 text-white" /></div>
											</button>
										{/if}
									{/each}
								</div>
							{/if}
						</div>
					</AnimatedCard>
				</div>
			{/each}
		{/if}

		{#if data.memories.length > 0}
			<Section title="Idővonal" description="A randi és az emlékek kronológiája.">
				<Timeline
					items={[
						{
							id: data.date.id,
							date: data.date.dateLabel,
							title: data.date.title ?? 'Randi',
							description: data.date.timeLabel,
							icon: Calendar,
							variant: 'date'
						},
						...data.memories.map((m) => ({
							id: m.id,
							date: new Date(m.createdAt).toLocaleDateString('hu-HU', {
								month: 'short',
								day: 'numeric'
							}),
							title: m.favoriteMoment ?? 'Emlék',
							description: m.notes ?? undefined,
							icon: BookHeart,
							variant: 'memory' as const
						}))
					]}
				/>
			</Section>
		{/if}

		{#if data.canAddMemory && data.date.status === 'completed'}
			<div class="actions">
				<AnimatedButton href="/dashboard/dates/{data.date.id}/memory" variant="primary" size="sm">
					Emlék hozzáadása ♥
				</AnimatedButton>
			</div>
		{/if}
	</div>
</div>

<Lightbox
	items={lightboxItems}
	bind:index={lightboxIndex}
	open={lightboxOpen}
	onClose={() => (lightboxOpen = false)}
/>

<Dialog
	open={showMemoryDeleteDialog}
	title="Emlék törlése"
	description="Biztosan törölni szeretnéd ezt az emléket? Ez a művelet nem vonható vissza."
	onClose={() => {
		showMemoryDeleteDialog = false;
		memoryToDelete = null;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				showMemoryDeleteDialog = false;
				memoryToDelete = null;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<form
			method="POST"
			action="?/deleteMemory"
			use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült törölni az emléket.'
						);
					} else if (result.type === 'success') {
						toastStore.success('Emlék törölve.');
					}
					showMemoryDeleteDialog = false;
					memoryToDelete = null;
					await update();
				};
			}}
			class="contents"
		>
			<input type="hidden" name="memoryId" value={memoryToDelete ?? ''} />
			<AnimatedButton type="submit" variant="primary" fullWidth>Törlés</AnimatedButton>
		</form>
	</div>
</Dialog>

<Dialog
	open={showDeleteDialog}
	title="Randi törlése"
	description="Biztosan törölni szeretnéd ezt a randit? Az összes emlék is törlődik. Ez a művelet nem vonható vissza."
	onClose={() => {
		showDeleteDialog = false;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				showDeleteDialog = false;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<form
			method="POST"
			action="?/deleteDate"
			use:enhance={() => {
				deleting = true;
				return async ({ result, update }) => {
					deleting = false;
					if (result.type === 'failure') {
						toastStore.error(
							typeof result.data?.error === 'string'
								? result.data.error
								: 'Nem sikerült törölni a randit.'
						);
					} else if (result.type === 'success') {
						toastStore.success('Randi törölve.');
					}
					showDeleteDialog = false;
					await update();
				};
			}}
			class="contents"
		>
			<AnimatedButton type="submit" variant="primary" fullWidth loading={deleting}>
				Törlés
			</AnimatedButton>
		</form>
	</div>
</Dialog>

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
		max-width: 600px;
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
		margin: 0 0 0.25rem;
	}

	.creator {
		font-size: 0.9rem;
		color: var(--text-muted);
		margin: 0;
	}

	.error {
		background: #fee;
		color: var(--danger);
		padding: 0.75rem 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1rem;
		font-size: 0.9rem;
		text-align: center;
	}

	.status-bar {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
		flex-wrap: wrap;
	}

	.status-button {
		display: flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 0.75rem;
		border-radius: 0.5rem;
		font-size: 0.8rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
		border: none;
	}

	.status-button:hover {
		opacity: 0.8;
	}

	.status-button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.details-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 1rem;
		margin-bottom: 1.5rem;
	}

	@media (max-width: 640px) {
		.details-grid {
			grid-template-columns: 1fr;
		}
	}

	.detail-item {
		display: flex;
		gap: 0.75rem;
	}

	.detail-icon {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 0.75rem;
	}

	.detail-label {
		font-size: 0.75rem;
		color: var(--text-muted);
		margin: 0 0 0.125rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.detail-value {
		font-size: 0.95rem;
		color: var(--text-primary);
		font-weight: 500;
		margin: 0;
	}

	.detail-sub {
		font-size: 0.85rem;
		color: var(--text-secondary);
		margin: 0.125rem 0 0;
	}

	.notes-section {
		padding: 0.5rem 0;
	}

	.notes-text {
		color: var(--text-secondary);
		font-style: italic;
		margin: 0;
	}

	.actions {
		display: flex;
		gap: 1rem;
		margin: 1.5rem 0;
		justify-content: center;
	}

	.date-actions {
		display: flex;
		gap: 0.75rem;
		justify-content: center;
		margin-bottom: 1.5rem;
	}

	.memory-section {
		padding: 0.5rem 0;
	}

	.memory-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.75rem;
	}

	.memory-actions {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.memory-action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border-radius: 0.5rem;
		color: var(--text-muted);
		transition: all 0.2s;
		text-decoration: none;
		background: none;
		border: none;
		cursor: pointer;
		padding: 0;
	}

	.memory-action-btn:hover {
		background: rgba(0, 0, 0, 0.05);
		color: var(--text-primary);
	}

	.rating {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-bottom: 1rem;
	}

	.star {
		font-size: 1.5rem;
		color: var(--text-muted);
	}

	.star.filled {
		color: #f59e0b;
	}

	.rating-text {
		margin-left: 0.5rem;
		font-size: 0.9rem;
		color: var(--text-secondary);
	}

	.memory-detail {
		color: var(--text-secondary);
		margin: 0.5rem 0;
		line-height: 1.6;
	}

	.memory-photos {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
		gap: 0.5rem;
		margin-top: 0.75rem;
	}

	.memory-photo {
		aspect-ratio: 1;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.memory-photo-btn {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: none;
		background: none;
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

	.memory-photo-btn:hover .open-overlay {
		opacity: 1;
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
</style>
