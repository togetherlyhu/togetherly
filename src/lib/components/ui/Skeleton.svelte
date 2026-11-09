<script lang="ts">
	import { cn } from '$lib/utils/cn';

	interface Props {
		class?: string;
		width?: string;
		height?: string;
		rounded?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
	}

	let { class: className, width, height, rounded = 'md' }: Props = $props();

	const roundedClasses: Record<string, string> = {
		sm: 'rounded',
		md: 'rounded-md',
		lg: 'rounded-lg',
		xl: 'rounded-xl',
		full: 'rounded-full'
	};
</script>

<div
	class={cn('animate-pulse bg-surface-2', roundedClasses[rounded], className)}
	style:width={width}
	style:height={height}
	aria-hidden="true"
></div>

<style>
	.animate-pulse {
		animation: skeleton-shimmer 1.6s ease-in-out infinite;
		background-image: linear-gradient(
			90deg,
			var(--surface-2) 0%,
			var(--surface-3) 50%,
			var(--surface-2) 100%
		);
		background-size: 200% 100%;
	}

	@keyframes skeleton-shimmer {
		0% {
			background-position: 200% 0;
		}
		100% {
			background-position: -200% 0;
		}
	}
</style>