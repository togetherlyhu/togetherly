<script lang="ts">
	import { cn } from '$lib/utils/cn';
	import { Loader, Check, AlertCircle, Clock, Upload } from 'lucide-svelte';

	interface Props {
		status: string;
		class?: string;
	}

	let { status, class: className }: Props = $props();

	const config: Record<string, { label: string; color: string; icon: any; spin?: boolean }> = {
		queued: { label: 'Várakozik', color: 'bg-surface-2 text-text-muted', icon: Clock },
		initializing: {
			label: 'Előkészítés',
			color: 'bg-status-planned-muted text-status-planned',
			icon: Loader,
			spin: true
		},
		uploading: {
			label: 'Feltöltés',
			color: 'bg-status-planned-muted text-status-planned',
			icon: Upload
		},
		completing: {
			label: 'Befejezés',
			color: 'bg-status-idea-muted text-status-idea',
			icon: Loader,
			spin: true
		},
		completed: {
			label: 'Kész',
			color: 'bg-status-completed-muted text-status-completed',
			icon: Check
		},
		failed: {
			label: 'Hiba',
			color: 'bg-status-cancelled-muted text-status-cancelled',
			icon: AlertCircle
		},
		cancelled: { label: 'Megszakítva', color: 'bg-surface-2 text-text-muted', icon: AlertCircle }
	};

	const c = $derived(config[status] ?? config.queued);
</script>

<span
	class={cn(
		'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
		c.color,
		className
	)}
>
	<c.icon class={cn('h-3 w-3', c.spin && 'animate-spin')} />
	{c.label}
</span>
