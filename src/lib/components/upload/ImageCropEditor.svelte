<script lang="ts">
	import { RotateCcw, RotateCw, ZoomIn } from 'lucide-svelte';

	let {
		file,
		onapply,
		oncancel
	}: { file: File; onapply: (file: File) => void; oncancel: () => void } = $props();

	const outputWidth = 1600;
	const outputHeight = 900;
	let canvas = $state<HTMLCanvasElement | undefined>();
	let loadedImage = $state<HTMLImageElement | null>(null);
	let loading = $state(true);
	let applying = $state(false);
	let error = $state<string | null>(null);
	let rotation = $state(0);
	let zoom = $state(1);
	let panX = $state(0);
	let panY = $state(0);
	let dragging = $state(false);
	let previousPointer = { x: 0, y: 0 };

	$effect(() => {
		const imageUrl = URL.createObjectURL(file);
		const image = new Image();
		loading = true;
		error = null;
		loadedImage = null;

		image.onload = () => {
			loadedImage = image;
			loading = false;
		};
		image.onerror = () => {
			loading = false;
			error = 'A kép nem tölthető be. Próbálj egy másik fájlt.';
		};
		image.src = imageUrl;

		return () => URL.revokeObjectURL(imageUrl);
	});

	function getMetrics(
		image: HTMLImageElement,
		target: HTMLCanvasElement,
		rotationDegrees: number,
		zoomLevel: number
	) {
		const radians = (rotationDegrees * Math.PI) / 180;
		const boundsWidth =
			Math.abs(image.naturalWidth * Math.cos(radians)) +
			Math.abs(image.naturalHeight * Math.sin(radians));
		const boundsHeight =
			Math.abs(image.naturalWidth * Math.sin(radians)) +
			Math.abs(image.naturalHeight * Math.cos(radians));
		const scale =
			Math.max(target.width / boundsWidth, target.height / boundsHeight) * zoomLevel || 1;
		return {
			radians,
			scale,
			maxPanX: Math.max(0, (boundsWidth * scale - target.width) / 2),
			maxPanY: Math.max(0, (boundsHeight * scale - target.height) / 2)
		};
	}

	function draw(
		target: HTMLCanvasElement,
		image: HTMLImageElement,
		rotationDegrees: number,
		zoomLevel: number,
		panXPosition: number,
		panYPosition: number
	) {
		const context = target.getContext('2d');
		if (!context) {
			error = 'A képszerkesztő nem érhető el ebben a böngészőben.';
			return;
		}

		const { radians, scale, maxPanX, maxPanY } = getMetrics(
			image,
			target,
			rotationDegrees,
			zoomLevel
		);
		context.fillStyle = '#fff';
		context.fillRect(0, 0, target.width, target.height);
		context.save();
		context.translate(
			target.width / 2 + panXPosition * maxPanX,
			target.height / 2 + panYPosition * maxPanY
		);
		context.rotate(radians);
		context.scale(scale, scale);
		context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
		context.restore();
	}

	$effect(() => {
		const image = loadedImage;
		const target = canvas;
		if (image && target) draw(target, image, rotation, zoom, panX, panY);
	});

	function rotate(amount: number) {
		rotation = (rotation + amount + 360) % 360;
		panX = 0;
		panY = 0;
	}

	function handlePointerDown(event: PointerEvent) {
		if (!canvas) return;
		dragging = true;
		previousPointer = { x: event.clientX, y: event.clientY };
		canvas.setPointerCapture(event.pointerId);
	}

	function handlePointerMove(event: PointerEvent) {
		if (!dragging || !loadedImage || !canvas) return;
		const bounds = canvas.getBoundingClientRect();
		const { maxPanX, maxPanY } = getMetrics(loadedImage, canvas, rotation, zoom);
		if (maxPanX > 0) {
			panX = Math.max(
				-1,
				Math.min(
					1,
					panX + ((event.clientX - previousPointer.x) * canvas.width) / bounds.width / maxPanX
				)
			);
		}
		if (maxPanY > 0) {
			panY = Math.max(
				-1,
				Math.min(
					1,
					panY + ((event.clientY - previousPointer.y) * canvas.height) / bounds.height / maxPanY
				)
			);
		}
		previousPointer = { x: event.clientX, y: event.clientY };
	}

	function handlePointerUp() {
		dragging = false;
	}

	async function applyCrop() {
		if (!loadedImage) return;
		applying = true;
		error = null;
		try {
			const output = document.createElement('canvas');
			output.width = outputWidth;
			output.height = outputHeight;
			draw(output, loadedImage, rotation, zoom, panX, panY);
			const blob = await new Promise<Blob>((resolve, reject) => {
				output.toBlob(
					(result) =>
						result ? resolve(result) : reject(new Error('Kép feldolgozása sikertelen.')),
					'image/jpeg',
					0.92
				);
			});
			const outputName = file.name.replace(/\.[^.]+$/, '') || 'banner';
			onapply(new File([blob], `${outputName}.jpg`, { type: 'image/jpeg' }));
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Nem sikerült feldolgozni a képet.';
		} finally {
			applying = false;
		}
	}
</script>

<div class="editor">
	{#if loading}
		<div class="editor-message" role="status">Kép betöltése…</div>
	{:else if loadedImage}
		<canvas
			bind:this={canvas}
			width={960}
			height={540}
			class:dragging
			aria-label="Húzd a képet a vágás beállításához"
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerUp}
		></canvas>

		<p class="hint">Húzd a képet a kivágás beállításához.</p>

		<div class="controls">
			<button
				type="button"
				class="control-button"
				onclick={() => rotate(-90)}
				aria-label="Forgatás balra"
			>
				<RotateCcw class="h-4 w-4" />
				<span>Balra</span>
			</button>
			<button
				type="button"
				class="control-button"
				onclick={() => rotate(90)}
				aria-label="Forgatás jobbra"
			>
				<RotateCw class="h-4 w-4" />
				<span>Jobbra</span>
			</button>
			<label class="zoom-control">
				<ZoomIn class="h-4 w-4" />
				<span>Nagyítás</span>
				<input type="range" min="1" max="3" step="0.01" bind:value={zoom} />
			</label>
		</div>
	{/if}

	{#if error}
		<p class="editor-error" role="alert">{error}</p>
	{/if}

	<div class="actions">
		<button type="button" class="secondary-button" onclick={oncancel} disabled={applying}>
			Mégsem
		</button>
		<button
			type="button"
			class="apply-button"
			onclick={applyCrop}
			disabled={!loadedImage || applying}
		>
			{applying ? 'Feldolgozás…' : 'Kivágás alkalmazása'}
		</button>
	</div>
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: 0.875rem;
	}

	canvas {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		border-radius: 0.75rem;
		background: #fff;
		object-fit: contain;
		touch-action: none;
		cursor: grab;
	}

	canvas.dragging {
		cursor: grabbing;
	}

	.editor-message,
	.hint {
		color: var(--text-secondary);
		font-size: 0.8rem;
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.control-button,
	.secondary-button,
	.apply-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		min-height: 2.5rem;
		padding: 0.5rem 0.75rem;
		border-radius: 0.625rem;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
	}

	.control-button,
	.secondary-button {
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--text-primary);
	}

	.zoom-control {
		display: flex;
		flex: 1 1 12rem;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.zoom-control input {
		flex: 1;
		min-width: 4rem;
		accent-color: var(--accent);
	}

	.actions {
		display: flex;
		gap: 0.5rem;
		margin-top: 0.25rem;
	}

	.secondary-button,
	.apply-button {
		flex: 1;
	}

	.apply-button {
		border: 0;
		background: var(--color-status-planned);
		color: white;
	}

	.control-button:disabled,
	.secondary-button:disabled,
	.apply-button:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	.editor-error {
		color: var(--color-status-cancelled);
		font-size: 0.8rem;
	}
</style>
