<script lang="ts">
	import logoUrl from '$lib/assets/logo.png';

	interface Props {
		size?: 'sm' | 'md' | 'lg';
		showText?: boolean;
		href?: string;
		class?: string;
	}

	let { size = 'md', showText = false, href, class: className = '' }: Props = $props();

	const sizes = {
		sm: { img: 'h-6 w-6', text: 'text-base' },
		md: { img: 'h-8 w-8', text: 'text-xl' },
		lg: { img: 'h-14 w-14', text: 'text-3xl' }
	} as const;

	const s = $derived(sizes[size]);
</script>

{#if href}
	<a {href} class="inline-flex items-center gap-2 {className}">
		<img src={logoUrl} alt="Togetherly" class="{s.img} rounded-lg object-contain" />
		{#if showText}
			<span class="font-serif font-bold text-ink-900 {s.text}">Togetherly</span>
		{/if}
	</a>
{:else}
	<span class="inline-flex items-center gap-2 {className}">
		<img src={logoUrl} alt="Togetherly" class="{s.img} rounded-lg object-contain" />
		{#if showText}
			<span class="font-serif font-bold text-ink-900 {s.text}">Togetherly</span>
		{/if}
	</span>
{/if}
