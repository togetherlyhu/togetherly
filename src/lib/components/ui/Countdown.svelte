<script lang="ts">
	import { cn } from '$lib/utils/cn';

	interface Props {
		targetDate: string; // ISO date
		label?: string;
		class?: string;
	}

	let { targetDate, label = 'Következő randi', class: className }: Props = $props();

	const now = $state(new Date());
	let interval: ReturnType<typeof setInterval> | undefined;

	$effect(() => {
		interval = setInterval(() => {
			now.setTime(Date.now());
		}, 60000);
		return () => {
			if (interval) clearInterval(interval);
		};
	});

	const diffDays = $derived.by(() => {
		const target = new Date(targetDate + 'T00:00:00');
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		return Math.round((target.getTime() - today.getTime()) / 86400000);
	});

	const text = $derived(diffDays <= 0 ? 'Ma' : diffDays === 1 ? 'Holnap' : `${diffDays} nap`);
</script>

<div
	class={cn(
		'inline-flex items-center gap-2 rounded-xl bg-status-planned-muted px-3 py-1.5 text-sm font-semibold text-status-planned',
		className
	)}
>
	<span>{label}:</span>
	<span class="font-serif">{text}</span>
</div>
