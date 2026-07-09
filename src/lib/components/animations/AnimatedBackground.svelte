<script lang="ts">
	import { cn } from '$lib/utils/cn';

	interface Props {
		class?: string;
		variant?: 'subtle' | 'lively';
	}

	let { class: className, variant = 'lively' }: Props = $props();
</script>

<div
	class={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
	aria-hidden="true"
>
	<div class="blob blob-a" class:blob-lively={variant === 'lively'}></div>
	<div class="blob blob-b" class:blob-lively={variant === 'lively'}></div>
	<div class="blob blob-c" class:blob-lively={variant === 'lively'}></div>
</div>

<style>
	.blob {
		position: absolute;
		border-radius: 999px;
		filter: blur(60px);
		opacity: 0.55;
	}

	.blob-a {
		top: -12vmax;
		left: -10vmax;
		width: 42vmax;
		height: 42vmax;
		background: radial-gradient(circle at 30% 30%, var(--color-blush-300), transparent 70%);
	}

	.blob-b {
		right: -8vmax;
		bottom: -14vmax;
		width: 38vmax;
		height: 38vmax;
		background: radial-gradient(circle at 70% 70%, var(--color-blush-200), transparent 70%);
	}

	.blob-c {
		top: 30%;
		left: 55%;
		width: 30vmax;
		height: 30vmax;
		opacity: 0.35;
		background: radial-gradient(circle at 50% 50%, var(--color-rosegold-300), transparent 70%);
	}

	.blob-lively.blob-a {
		animation: drift-a 22s ease-in-out infinite;
	}
	.blob-lively.blob-b {
		animation: drift-b 26s ease-in-out infinite;
	}
	.blob-lively.blob-c {
		animation: drift-c 30s ease-in-out infinite;
	}

	@keyframes drift-a {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
		}
		50% {
			transform: translate(4vmax, 3vmax) scale(1.08);
		}
	}
	@keyframes drift-b {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
		}
		50% {
			transform: translate(-3vmax, -4vmax) scale(1.05);
		}
	}
	@keyframes drift-c {
		0%,
		100% {
			transform: translate(0, 0) scale(1);
		}
		50% {
			transform: translate(-2vmax, 3vmax) scale(1.12);
		}
	}
</style>
