<script lang="ts">
	import { X, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-svelte';
	import { fade } from 'svelte/transition';
	import { popIn } from '$lib/motion/transitions';
	import { cn } from '$lib/utils/cn';
	import ImagePreview from './ImagePreview.svelte';

	interface Item {
		id: string;
		url: string;
		name: string;
		mimeType: string;
	}

	interface Props {
		items: Item[];
		index: number;
		open: boolean;
		onClose: () => void;
		onIndexChange?: (index: number) => void;
		ondownload?: (item: Item) => void;
	}

	let { items, index = $bindable(0), open, onClose, onIndexChange, ondownload }: Props = $props();

	let dialogRef: HTMLDivElement | undefined = $state();
	let videoUrl = $state<string | null>(null);
	let imageUrl = $state<string | null>(null);
	let videoLoading = $state(false);
	let imageLoaded = $state(false);

	async function loadVideoUrl(item: Item) {
		videoUrl = null;
		videoLoading = true;
		try {
			let res = await fetch(`/api/files/${item.id}/url?variant=transcoded`);
			if (res.ok) {
				const d = await res.json();
				if (d.url) {
					videoUrl = d.url;
					videoLoading = false;
					return;
				}
			}
			res = await fetch(`/api/files/${item.id}/url?variant=original`);
			if (res.ok) {
				const d = await res.json();
				if (d.url) videoUrl = d.url;
			}
		} catch {}
		videoLoading = false;
	}

	async function loadImageUrl(item: Item) {
		imageUrl = null;
		try {
			const res = await fetch(`/api/files/${item.id}/url?variant=large`);
			if (res.ok) {
				const d = await res.json();
				if (d.url) {
					imageUrl = d.url;
					return;
				}
			}
		} catch {}
		imageUrl = item.url;
	}

	$effect(() => {
		if (!open || !current) return;
		imageLoaded = false;
		if (current.mimeType.startsWith('video/')) {
			loadVideoUrl(current);
		} else {
			imageUrl = null;
			videoUrl = null;
			videoLoading = false;
			loadImageUrl(current);
		}
	});

	function prev() {
		if (index > 0) {
			index -= 1;
			onIndexChange?.(index);
		}
	}

	function next() {
		if (index < items.length - 1) {
			index += 1;
			onIndexChange?.(index);
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'Escape') onClose();
		else if (e.key === 'ArrowLeft') prev();
		else if (e.key === 'ArrowRight') next();
	}

	const current = $derived(items[index]);

	$effect(() => {
		if (!open || typeof document === 'undefined') return;
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = prevOverflow;
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open && current}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-modal flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
		onclick={(e) => {
			if (e.target === e.currentTarget) onClose();
		}}
		transition:fade={{ duration: 200 }}
		role="dialog"
		aria-modal="true"
		aria-label="Kép előnézet"
		tabindex="-1"
	>
		<div
			bind:this={dialogRef}
			class="relative flex max-h-full max-w-5xl flex-col items-center gap-3"
			transition:popIn
		>
			{#key current.id}
				<div
					class="flex max-h-[75vh] w-full items-center justify-center"
					in:popIn={{ duration: 250 }}
				>
					{#if current.mimeType.startsWith('video/')}
						{#if videoLoading}
							<div class="flex h-32 w-32 items-center justify-center text-white">
								<Loader2 class="h-8 w-8 animate-spin" />
							</div>
						{:else if videoUrl}
							<video
								class="max-h-[75vh] max-w-full rounded-lg bg-black"
								controls
								autoplay
								preload="metadata"
								src={videoUrl}
							>
								<track kind="captions" />
							</video>
						{:else}
							<p class="text-white">Nem sikerült betölteni a videót.</p>
						{/if}
					{:else}
						{#if !imageLoaded}
							<div class="flex h-32 w-32 items-center justify-center text-white">
								<Loader2 class="h-8 w-8 animate-spin" />
							</div>
						{/if}
						<img
							src={imageUrl || current.url}
							alt={current.name}
							class="max-h-[75vh] max-w-full rounded-lg object-contain"
							class:hidden={!imageLoaded}
							onload={() => (imageLoaded = true)}
							onerror={() => (imageLoaded = true)}
						/>
					{/if}
				</div>
			{/key}

			<div class="flex w-full flex-col items-center gap-3 text-white">
				<div class="flex w-full items-center justify-between gap-3">
					<span class="shrink-0 text-xs opacity-70 whitespace-nowrap"
						>{index + 1} / {items.length}</span
					>
					<span class="truncate text-sm font-medium">{current.name}</span>
				</div>
				<div class="flex items-center gap-2">
					{#if index > 0}
						<button
							type="button"
							class="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
							onclick={prev}
							aria-label="Előző"
						>
							<ChevronLeft class="h-4 w-4" />
						</button>
					{:else}
						<span class="h-9 w-9"></span>
					{/if}
					{#if ondownload}
						<button
							type="button"
							class="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-sm transition-colors hover:bg-white/25"
							onclick={() => ondownload(current)}
						>
							<Download class="h-4 w-4" />
							Letöltés
						</button>
					{/if}
					{#if index < items.length - 1}
						<button
							type="button"
							class="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
							onclick={next}
							aria-label="Következő"
						>
							<ChevronRight class="h-4 w-4" />
						</button>
					{:else}
						<span class="h-9 w-9"></span>
					{/if}
				</div>
			</div>

			<button
				type="button"
				class="absolute -top-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
				onclick={onClose}
				aria-label="Bezárás"
			>
				<X class="h-4 w-4" />
			</button>
		</div>
	</div>
{/if}
