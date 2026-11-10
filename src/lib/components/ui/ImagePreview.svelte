<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { Loader2 } from 'lucide-svelte';

	let {
		fileId,
		alt = '',
		variant = 'small',
		aspectRatio = '1/1',
		class: className = '',
		showLoader = true,
		blurhash = undefined,
		onload = undefined
	}: {
		fileId: string;
		alt?: string;
		variant?: 'thumb' | 'small' | 'medium' | 'large' | 'original';
		aspectRatio?: string;
		class?: string;
		showLoader?: boolean;
		blurhash?: string;
		onload?: () => void;
	} = $props();

	let imgRef = $state<HTMLImageElement | null>(null);
	let containerRef = $state<HTMLDivElement | null>(null);
	let loaded = $state(false);
	let error = $state(false);
	let inView = $state(false);
	let imageUrl = $state('');
	let abortController: AbortController | null = null;

	const placeholderUrl = $derived(
		blurhash
			? `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23e2e8f0" width="100" height="100"/></svg>`)}`
			: ''
	);

	function getVariantUrl(fid: string, v: string): string {
		return `/api/files/${fid}/url?variant=${v}`;
	}

	onMount(() => {
		if (!containerRef) return;

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						inView = true;
						observer.disconnect();
						break;
					}
				}
			},
			{ rootMargin: '200px' }
		);

		observer.observe(containerRef);

		return () => observer.disconnect();
	});

	onDestroy(() => {
		abortController?.abort();
	});

	$effect(() => {
		if (inView && fileId) {
			fetchImage(fileId, variant);
		}
		return () => {
			abortController?.abort();
		};
	});

	async function fetchImage(fid: string, v: string) {
		abortController?.abort();
		abortController = new AbortController();

		try {
			const res = await fetch(`/api/files/${fid}/url?variant=${v}`, {
				signal: abortController.signal
			});
			if (!res.ok) {
				error = true;
				return;
			}
			const data = await res.json();
			imageUrl = data.url;
		} catch (e) {
			if (e instanceof DOMException && e.name === 'AbortError') return;
			error = true;
		}
	}

	function handleLoad() {
		loaded = true;
		error = false;
		onload?.();
	}

	function handleError() {
		error = true;
		loaded = false;
	}
</script>

<div
	bind:this={containerRef}
	class="image-preview {className}"
	style="aspect-ratio: {aspectRatio}"
>
	{#if blurhash && !loaded}
		<div class="blur-placeholder" style="background-image: url({placeholderUrl})"></div>
	{/if}

	{#if showLoader && !loaded && !error}
		<div class="loader">
			<Loader2 class="h-5 w-5 animate-spin" />
		</div>
	{/if}

	{#if error}
		<div class="error-state">
			<span class="error-text">Nem sikerült betölteni</span>
		</div>
	{/if}

	{#if imageUrl}
		<img
			bind:this={imgRef}
			src={imageUrl}
			alt={alt}
			class="preview-image"
			class:loaded
			loading="lazy"
			decoding="async"
			onload={handleLoad}
			onerror={handleError}
		/>
	{/if}
</div>

<style>
	.image-preview {
		position: relative;
		overflow: hidden;
		border-radius: 0.75rem;
		background: var(--bg-secondary, #f1f5f9);
	}

	.blur-placeholder {
		position: absolute;
		inset: 0;
		background-size: cover;
		background-position: center;
		filter: blur(20px);
		transform: scale(1.1);
		transition: opacity 0.3s ease;
	}

	.blur-placeholder:has(+ .preview-image.loaded) {
		opacity: 0;
	}

	.loader {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--text-muted, #94a3b8);
	}

	.error-state {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--bg-secondary, #f1f5f9);
	}

	.error-text {
		font-size: 0.75rem;
		color: var(--text-muted, #94a3b8);
	}

	.preview-image {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0;
		transition: opacity 0.3s ease;
	}

	.preview-image.loaded {
		opacity: 1;
	}
</style>
