<script lang="ts">
	import { cn } from '$lib/utils/cn';
	import Skeleton from './Skeleton.svelte';

	interface Props {
		class?: string;
		lines?: number;
	}

	let { class: className, lines = 3 }: Props = $props();
</script>

<div class={cn('rounded-2xl border border-border-subtle bg-surface-1 p-6 shadow-card', className)}>
	<Skeleton height="1.25rem" width="60%" rounded="md" class="mb-3" />
	{#each Array(lines) as _}
		<Skeleton height="0.875rem" width="100%" rounded="sm" class="mb-2 last:mb-0" />
	{/each}
</div>
