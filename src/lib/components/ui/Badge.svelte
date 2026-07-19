<script lang="ts">
	import { cn } from '$lib/utils/cn';

	type BadgeVariant = 'info' | 'success' | 'warning' | 'error' | 'critical' | 'audit';

	let { variant = 'info', label }: { variant?: BadgeVariant; label: string } = $props();

	const variantClasses: Record<BadgeVariant, string> = {
		info: 'bg-blue-100 text-blue-700',
		success: 'bg-green-100 text-green-700',
		warning: 'bg-amber-100 text-amber-700',
		error: 'bg-red-100 text-red-700',
		critical: 'bg-red-200 text-red-900',
		audit: 'bg-purple-100 text-purple-700'
	};
</script>

<span
	class={cn(
		'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tracking-wide',
		variantClasses[variant]
	)}
>
	{label}
</span>
