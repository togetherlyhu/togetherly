<script lang="ts">
	import { ChevronLeft } from 'lucide-svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';

	interface Props {
		onPrev?: () => void;
		showPrev?: boolean;
		prevDisabled?: boolean;
		nextLabel: string;
		nextDisabled?: boolean;
		nextType?: 'button' | 'submit';
		nextLoading?: boolean;
		onNext?: () => void;
	}

	let {
		onPrev,
		showPrev = true,
		prevDisabled = false,
		nextLabel,
		nextDisabled = false,
		nextType = 'button',
		nextLoading = false,
		onNext
	}: Props = $props();
</script>

<div
	class="fixed inset-x-0 bottom-0 z-sticky border-t border-border-subtle/70 bg-surface-1/90 px-4 py-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-lg sm:px-8"
>
	<div class="mx-auto flex max-w-2xl items-center justify-between gap-4">
		{#if showPrev}
			<button
				type="button"
				onclick={onPrev}
				disabled={prevDisabled}
				class="inline-flex h-12 items-center gap-1.5 rounded-2xl px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:active:scale-100"
			>
				<ChevronLeft class="h-4 w-4" aria-hidden="true" />
				Vissza
			</button>
		{:else}
			<span></span>
		{/if}

		<AnimatedButton
			type={nextType}
			disabled={nextDisabled}
			loading={nextLoading}
			onclick={nextType === 'button' ? onNext : undefined}
			size="lg"
		>
			{nextLabel}
		</AnimatedButton>
	</div>
</div>
