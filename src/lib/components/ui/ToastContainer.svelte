<script lang="ts">
	import { toastStore } from '$lib/stores/toast.svelte';
	import Toast from './Toast.svelte';
	import { popIn } from '$lib/motion/transitions';
</script>

<div
	class="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end"
	aria-live="polite"
>
	{#each toastStore.items as toast (toast.id)}
		<div transition:popIn>
			<Toast {toast} />
		</div>
	{/each}
</div>
