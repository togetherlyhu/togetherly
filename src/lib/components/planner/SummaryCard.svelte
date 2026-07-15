<script lang="ts">
	interface Props {
		title?: string | null;
		dateTypeLabel: string;
		moodLabel: string;
		dateLabel: string;
		timeLabel: string;
		budgetLabel: string;
	}

	let { title, dateTypeLabel, moodLabel, dateLabel, timeLabel, budgetLabel }: Props = $props();
</script>

<div
	class="rounded-2xl bg-gradient-to-br from-blush-500 to-rosegold-500 p-6 text-white shadow-glow sm:p-8"
>
	<p class="text-sm font-medium text-white/80">A ti randitok</p>
	<h3 class="mt-1 font-serif text-3xl">{title || dateTypeLabel}</h3>
	<p class="mt-1 text-white/90">{moodLabel} hangulat</p>

	<div class="mt-6 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
		<div class="rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
			<p class="text-white/70">Dátum</p>
			<p class="font-medium">{dateLabel}</p>
		</div>
		<div class="rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
			<p class="text-white/70">Időpont</p>
			<p class="font-medium">{timeLabel}</p>
		</div>
		<div class="rounded-xl bg-white/15 px-4 py-3 backdrop-blur">
			<p class="text-white/70">Keret</p>
			<p class="font-medium">{budgetLabel}</p>
		</div>
	</div>
</div>
