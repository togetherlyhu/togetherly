<script lang="ts">
	import type { ComponentType } from 'svelte';
	import { Pencil } from 'lucide-svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';

	export interface ReviewItem {
		label: string;
		value: string;
	}

	interface Props {
		title: string;
		icon?: ComponentType;
		items: ReviewItem[];
		onEdit: () => void;
	}

	let { title, icon: Icon, items, onEdit }: Props = $props();
</script>

<AnimatedCard padding="md" class="flex flex-col gap-3">
	<div class="flex items-center justify-between">
		<div class="flex items-center gap-2.5">
			{#if Icon}
				<span
					class="flex h-9 w-9 items-center justify-center rounded-xl bg-status-planned-muted text-status-planned"
				>
					<Icon class="h-4 w-4" aria-hidden="true" />
				</span>
			{/if}
			<h3 class="font-serif text-lg text-text-primary">{title}</h3>
		</div>
		<button
			type="button"
			onclick={onEdit}
			aria-label="{title} szerkesztése"
			class="flex h-9 w-9 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-status-planned"
		>
			<Pencil class="h-4 w-4" aria-hidden="true" />
		</button>
	</div>
	<dl class="grid gap-1.5">
		{#each items as item (item.label)}
			<div class="flex items-baseline justify-between gap-4 text-sm">
				<dt class="text-text-muted">{item.label}</dt>
				<dd class="text-right font-medium text-text-primary">{item.value}</dd>
			</div>
		{/each}
	</dl>
</AnimatedCard>
