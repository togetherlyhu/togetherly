<script lang="ts">
	import { cn } from '$lib/utils/cn';
	import { Calendar, Heart, Star } from 'lucide-svelte';

	interface Props {
		totalDates: number;
		completedDates: number;
		memories: number;
		class?: string;
	}

	let { totalDates, completedDates, memories, class: className }: Props = $props();

	const stats = $derived([
		{ label: 'Randik', value: totalDates, icon: Calendar, color: 'text-status-planned' },
		{ label: 'Megvalósítva', value: completedDates, icon: Heart, color: 'text-status-completed' },
		{ label: 'Emlékek', value: memories, icon: Star, color: 'text-status-idea' }
	]);
</script>

<div class={cn('grid grid-cols-3 gap-3', className)}>
	{#each stats as stat (stat.label)}
		<div class="rounded-2xl border border-border-subtle bg-surface-1 p-4 text-center shadow-card">
			<stat.icon class={cn('mx-auto h-5 w-5', stat.color)} />
			<p class="mt-2 font-serif text-2xl text-text-primary">{stat.value}</p>
			<p class="text-xs text-text-muted">{stat.label}</p>
		</div>
	{/each}
</div>
