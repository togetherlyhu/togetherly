<script lang="ts">
	interface Props {
		value: number;
		max?: number;
		label?: string;
		variant?: 'bar' | 'dots';
		steps?: number;
		currentStep?: number;
	}

	let { value, max = 100, label, variant = 'bar', steps = 0, currentStep = 0 }: Props = $props();

	const percent = $derived(Math.min(100, Math.max(0, (value / max) * 100)));
</script>

{#if variant === 'dots' && steps > 0}
	<div
		class="flex items-center justify-center gap-2"
		role="progressbar"
		aria-valuenow={currentStep + 1}
		aria-valuemin={1}
		aria-valuemax={steps}
	>
		{#each Array(steps) as _, index (index)}
			<span
				class="h-2 rounded-full transition-[width,background-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
				class:w-6={index === currentStep}
				class:bg-blush-500={index <= currentStep}
				class:w-2={index !== currentStep}
				class:bg-mist-200={index > currentStep}
			></span>
		{/each}
	</div>
{:else}
	<div class="w-full">
		{#if label}
			<div class="mb-2 flex items-center justify-between text-xs font-medium text-ink-600">
				<span>{label}</span>
				<span>{Math.round(percent)}%</span>
			</div>
		{/if}
		<div
			class="h-2 w-full overflow-hidden rounded-full bg-mist-200"
			role="progressbar"
			aria-valuenow={Math.round(percent)}
			aria-valuemin={0}
			aria-valuemax={100}
		>
			<div
				class="h-full rounded-full bg-gradient-to-r from-blush-400 via-blush-500 to-rosegold-500 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
				style:width="{percent}%"
			></div>
		</div>
	</div>
{/if}
