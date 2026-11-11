<script lang="ts">
	import { fly } from 'svelte/transition';

	interface Phase {
		label: string;
	}

	interface Props {
		value: number;
		max?: number;
		label?: string;
		variant?: 'bar' | 'dots' | 'phases';
		steps?: number;
		currentStep?: number;
		phases?: Phase[];
		currentPhase?: number;
	}

	let {
		value,
		max = 100,
		label,
		variant = 'bar',
		steps = 0,
		currentStep = 0,
		phases = [],
		currentPhase = 0
	}: Props = $props();

	const percent = $derived(Math.min(100, Math.max(0, (value / max) * 100)));
	const phaseProgress = $derived(
		max > 1 ? Math.min(100, Math.max(0, ((value - 1) / (max - 1)) * 100)) : 100
	);
	const activeDotIndex = $derived(
		Math.min(phases.length - 1, Math.floor((phaseProgress / 100) * (phases.length - 1)))
	);
	const phaseLabel = $derived(phases[currentPhase]?.label ?? '');
</script>

{#if variant === 'phases' && phases.length > 0}
	<div
		class="phases-progress"
		role="progressbar"
		aria-valuenow={value}
		aria-valuemin={1}
		aria-valuemax={max}
	>
		<div class="phases-label-wrap">
			{#key phaseLabel}
				<div
					class="phases-label"
					in:fly={{ y: 6, duration: 250 }}
					out:fly={{ y: -6, duration: 150 }}
				>
					{phaseLabel}
				</div>
			{/key}
		</div>
		<div class="phases-bar">
			<span class="phases-track" aria-hidden="true"></span>
			<span class="phases-fill" style:width="{phaseProgress}%" aria-hidden="true"></span>
			{#each phases as _, index (index)}
				<div class="phase-dot-wrap">
					<span
						class="phase-dot"
						class:done={index < activeDotIndex}
						class:active={index === activeDotIndex}
					></span>
					{#if index < phases.length - 1}
						<span class="phase-line" class:done={index < activeDotIndex}></span>
					{/if}
				</div>
			{/each}
		</div>
	</div>
{:else if variant === 'dots' && steps > 0}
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
				class:bg-surface-2={index > currentStep}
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
			class="h-2 w-full overflow-hidden rounded-full bg-surface-2"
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

<style>
	.phases-progress {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.phases-label-wrap {
		height: 1rem;
		overflow: hidden;
	}

	.phases-label {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--color-ink-600);
		text-align: center;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.phases-bar {
		position: relative;
		display: flex;
		align-items: center;
		isolation: isolate;
	}

	.phases-track,
	.phases-fill {
		position: absolute;
		left: 5px;
		right: 5px;
		top: 50%;
		height: 2px;
		transform: translateY(-50%);
		z-index: -1;
	}

	.phases-track {
		background: var(--color-mist-200);
	}

	.phases-fill {
		right: auto;
		background: linear-gradient(90deg, var(--color-blush-400), var(--color-rosegold-500));
		transition: width 0.55s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.phase-dot-wrap {
		display: flex;
		align-items: center;
		flex: 1;
	}

	.phase-dot-wrap:last-child {
		flex: 0;
	}

	.phase-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--color-mist-200);
		transition:
			background 0.4s cubic-bezier(0.16, 1, 0.3, 1),
			transform 0.4s cubic-bezier(0.16, 1, 0.3, 1),
			box-shadow 0.4s ease;
		flex-shrink: 0;
	}

	.phase-dot.active {
		background: linear-gradient(135deg, var(--color-blush-400), var(--color-rosegold-500));
		transform: scale(1.3);
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.25);
		animation: pulse-ring 1.5s ease-in-out infinite;
	}

	.phase-dot.done {
		background: var(--color-blush-500);
	}

	.phase-line {
		flex: 1;
		height: 2px;
		background: transparent;
	}

	.phase-line.done {
		background: transparent;
	}

	@keyframes pulse-ring {
		0%,
		100% {
			box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.25);
		}
		50% {
			box-shadow: 0 0 0 5px rgba(232, 135, 158, 0.12);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.phases-fill,
		.phase-dot,
		.phase-line {
			transition-duration: 0.01ms;
		}

		.phase-dot.active {
			animation: none;
		}
	}
</style>
