<script lang="ts">
	interface Props {
		category: string;
		icon?: string | null;
		size?: 'sm' | 'md';
	}

	let { category, icon = null, size = 'md' }: Props = $props();

	const CATEGORIES: Record<string, { label: string; colors: string; icon: string }> = {
		feature: { label: 'Jellemző', colors: 'bg-pink-100 text-pink-700', icon: '✨' },
		improvement: { label: 'Fejlesztés', colors: 'bg-green-100 text-green-700', icon: '🚀' },
		fix: { label: 'Javítás', colors: 'bg-red-100 text-red-700', icon: '🐛' },
		security: { label: 'Biztonság', colors: 'bg-orange-100 text-orange-700', icon: '🔒' },
		performance: { label: 'Teljesítmény', colors: 'bg-emerald-100 text-emerald-700', icon: '⚡' },
		ui: { label: 'Felület', colors: 'bg-purple-100 text-purple-700', icon: '🎨' },
		mobile: { label: 'Mobil', colors: 'bg-teal-100 text-teal-700', icon: '📱' },
		infrastructure: { label: 'Infrastruktúra', colors: 'bg-blue-100 text-blue-700', icon: '🏗️' }
	};

	const cat = $derived(CATEGORIES[category] ?? CATEGORIES.feature);
	const displayIcon = $derived(icon || cat.icon);

	const sizeClass = $derived(
		size === 'sm' ? 'px-1.5 py-0.5 text-[0.65rem] gap-0.5' : 'px-2 py-0.5 text-xs gap-1'
	);
</script>

<span class="inline-flex items-center rounded-full font-medium {cat.colors} {sizeClass}">
	<span aria-hidden="true">{displayIcon}</span>
	{cat.label}
</span>
