<script lang="ts">
	import { onMount } from 'svelte';

	let target = $state<{ label: string; date: Date; days: number } | null>(null);

	function nextTarget(now = new Date()) {
		const budapest = new Intl.DateTimeFormat('en-CA', {
			timeZone: 'Europe/Budapest',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).format(now);
		const [year, month, day] = budapest.split('-').map(Number);
		const candidates = [
			{ label: 'adventi szezonig', date: new Date(year, 11, 1) },
			{ label: 'szentestéig', date: new Date(year, 11, 24) },
			{ label: 'karácsonyig', date: new Date(year, 11, 25) },
			{ label: 'szilveszterig', date: new Date(year, 11, 31) },
			{ label: 'a következő karácsonyi szezonig', date: new Date(year + 1, 10, 15) }
		].filter((item) => item.date.getTime() > new Date(year, month - 1, day).getTime());
		const first = candidates[0];
		if (!first) return null;
		const localToday = new Date(year, month - 1, day);
		return { ...first, days: Math.ceil((first.date.getTime() - localToday.getTime()) / 86400000) };
	}

	onMount(() => {
		target = nextTarget();
	});
</script>

{#if target}
	<div class="countdown" aria-label={`Még ${target.days} nap a következő ${target.label}`}>
		<span>{target.days}</span>
		<small>nap {target.label}</small>
	</div>
{/if}

<style>
	.countdown {
		display: flex;
		align-items: baseline;
		gap: 0.45rem;
		padding: 0.35rem 0.65rem;
		border: 1px solid rgba(216, 173, 100, 0.45);
		border-radius: 999px;
		background: rgba(255, 250, 247, 0.7);
		color: var(--text-secondary);
	}
	.countdown span {
		color: var(--christmas-red);
		font-family: 'Lora', Georgia, serif;
		font-size: 1.25rem;
		font-weight: 700;
	}
	small {
		font-size: 0.72rem;
	}
</style>
