<script lang="ts">
	import { motionPreference } from '$lib/stores/motionPreference.svelte';

	interface Props {
		/** Increment this number to fire a new confetti burst. */
		trigger: number;
	}

	let { trigger }: Props = $props();

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let rafId: number | null = null;

	interface Particle {
		x: number;
		y: number;
		vx: number;
		vy: number;
		rotation: number;
		vr: number;
		size: number;
		color: string;
		life: number;
	}

	const colors = ['#F8C8DC', '#FFC0CB', '#FFE4EC', '#B76E79', '#E8C4C4', '#FFFFFF'];

	function burst() {
		if (!canvasEl || motionPreference.reduced) return;
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;

		const dpr = window.devicePixelRatio || 1;
		canvasEl.width = window.innerWidth * dpr;
		canvasEl.height = window.innerHeight * dpr;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		const particles: Particle[] = Array.from({ length: 140 }, () => ({
			x: window.innerWidth / 2 + (Math.random() - 0.5) * 220,
			y: window.innerHeight * 0.35,
			vx: (Math.random() - 0.5) * 14,
			vy: -Math.random() * 14 - 6,
			rotation: Math.random() * Math.PI * 2,
			vr: (Math.random() - 0.5) * 0.3,
			size: 6 + Math.random() * 6,
			color: colors[Math.floor(Math.random() * colors.length)],
			life: 1
		}));

		const gravity = 0.35;
		const drag = 0.995;

		function frame() {
			if (!ctx || !canvasEl) return;
			ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
			let alive = false;
			for (const particle of particles) {
				particle.vy += gravity;
				particle.vx *= drag;
				particle.vy *= drag;
				particle.x += particle.vx;
				particle.y += particle.vy;
				particle.rotation += particle.vr;
				particle.life -= 0.008;

				if (particle.life > 0 && particle.y < window.innerHeight + 40) {
					alive = true;
					ctx.save();
					ctx.globalAlpha = Math.max(particle.life, 0);
					ctx.translate(particle.x, particle.y);
					ctx.rotate(particle.rotation);
					ctx.fillStyle = particle.color;
					ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
					ctx.restore();
				}
			}

			if (alive) {
				rafId = requestAnimationFrame(frame);
			} else {
				ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
			}
		}

		if (rafId) cancelAnimationFrame(rafId);
		frame();
	}

	$effect(() => {
		if (trigger > 0) burst();
	});

	$effect(() => {
		return () => {
			if (rafId) cancelAnimationFrame(rafId);
		};
	});
</script>

<canvas bind:this={canvasEl} class="pointer-events-none fixed inset-0 z-[300]" aria-hidden="true"
></canvas>
