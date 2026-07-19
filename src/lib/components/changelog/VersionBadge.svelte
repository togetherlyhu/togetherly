<script lang="ts">
	interface Props {
		version: string;
		size?: 'sm' | 'md' | 'lg';
	}

	let { version, size = 'md' }: Props = $props();

	const isBeta = $derived(version.toLowerCase().includes('beta'));
	const isAlpha = $derived(version.toLowerCase().includes('alpha'));
	const isCanary = $derived(version.toLowerCase().includes('canary'));

	const versionClass = $derived(
		isCanary
			? 'bg-gray-100 text-gray-700 border-gray-200'
			: isAlpha
				? 'bg-amber-50 text-amber-700 border-amber-200'
				: isBeta
					? 'bg-orange-50 text-orange-700 border-orange-200'
					: 'bg-gradient-to-r from-blush-50 to-rosegold-300/30 text-blush-700 border-blush-200'
	);

	const sizeClass = $derived(
		size === 'sm'
			? 'px-2 py-0.5 text-[0.65rem]'
			: size === 'lg'
				? 'px-3.5 py-1 text-sm'
				: 'px-2.5 py-0.5 text-xs'
	);
</script>

<span
	class="inline-flex items-center rounded-full border font-semibold tracking-wide {versionClass} {sizeClass}"
>
	v{version}
</span>
