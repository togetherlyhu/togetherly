<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ArrowLeft } from 'lucide-svelte';
	import { cn } from '$lib/utils/cn';

	interface Props {
		title: string;
		subtitle?: string;
		backHref?: string;
		backLabel?: string;
		class?: string;
		actions?: Snippet;
	}

	let {
		title,
		subtitle,
		backHref,
		backLabel = 'Vissza',
		class: className,
		actions
	}: Props = $props();
</script>

<header
	class={cn('mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}
>
	<div class="flex items-start gap-3">
		{#if backHref}
			<a
				href={backHref}
				class="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-1 text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
				aria-label={backLabel}
			>
				<ArrowLeft class="h-4 w-4" />
			</a>
		{/if}
		<div>
			<h1 class="font-serif text-2xl text-text-primary sm:text-3xl">{title}</h1>
			{#if subtitle}
				<p class="mt-1 text-sm text-text-secondary">{subtitle}</p>
			{/if}
		</div>
	</div>
	{#if actions}
		<div class="flex items-center gap-2">
			{@render actions()}
		</div>
	{/if}
</header>
