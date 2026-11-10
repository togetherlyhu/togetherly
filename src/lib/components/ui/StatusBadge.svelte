<script lang="ts">
	import { getDateStatus } from '$lib/config/dateStatus';
	import { cn } from '$lib/utils/cn';

	interface Props {
		status: string;
		class?: string;
	}

	let { status, class: className }: Props = $props();
	const cfg = $derived(getDateStatus(status));
</script>

<span
	class={cn(
		'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
		cfg.badgeColor,
		className
	)}
>
	<span class={cn('h-1.5 w-1.5 rounded-full', cfg.dotColor)}></span>
	{cfg.label}
</span>
