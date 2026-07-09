<script lang="ts">
	import type { ComponentType, Snippet } from 'svelte';

	interface Props {
		icon?: ComponentType;
		title: string;
		subtitle?: string;
		children: Snippet;
	}

	let { icon: Icon, title, subtitle, children }: Props = $props();
</script>

<div class="w-full">
	{#if Icon}
		<span
			class="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-blush-100 to-blush-200 text-blush-700 shadow-soft"
		>
			<Icon class="h-7 w-7" aria-hidden="true" />
		</span>
	{/if}
	<h2 class="font-serif text-3xl text-ink-900 sm:text-4xl">{title}</h2>
	{#if subtitle}
		<p class="mt-2 max-w-xl text-base text-ink-600">{subtitle}</p>
	{/if}
	<div class="mt-8">
		{@render children()}
	</div>
</div>
