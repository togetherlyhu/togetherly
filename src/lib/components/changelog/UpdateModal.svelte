<script lang="ts">
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import VersionBadge from './VersionBadge.svelte';
	import CategoryBadge from './CategoryBadge.svelte';
	import { Sparkles } from 'lucide-svelte';
	import type { ChangelogEntryRecord } from '$lib/server/db/schema';

	interface Props {
		open: boolean;
		entry: (ChangelogEntryRecord & { renderedContent?: string | null }) | null;
		onDismiss: () => void;
		onReadMore: (slug: string) => void;
	}

	let { open, entry, onDismiss, onReadMore }: Props = $props();
</script>

<Dialog {open} title={entry?.title ?? ''} onClose={onDismiss}>
	{#if entry}
		<div class="modal-content">
			<div class="flex flex-wrap items-center gap-2">
				<VersionBadge version={entry.version} size="lg" />
				<CategoryBadge category={entry.category} icon={entry.icon} />
			</div>

			{#if entry.shortDescription}
				<p class="text-sm leading-relaxed" style="color: var(--text-secondary)">
					{entry.shortDescription}
				</p>
			{/if}

			<div class="new-badge">
				<Sparkles class="h-4 w-4 text-amber-500" />
				<span class="text-xs font-medium text-amber-700">Új frissítés!</span>
			</div>
		</div>

		<div class="flex gap-3 mt-4">
			<AnimatedButton variant="secondary" onclick={onDismiss} fullWidth>
				Elutasítás
			</AnimatedButton>
			<AnimatedButton
				variant="primary"
				fullWidth
				onclick={() => entry?.slug && onReadMore(entry.slug)}
			>
				Részletek
			</AnimatedButton>
		</div>
	{/if}
</Dialog>

<style>
	.modal-content {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.new-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.375rem 0.75rem;
		background: linear-gradient(135deg, #fffbeb, #fef3c7);
		border: 1px solid #fde68a;
		border-radius: 999px;
		width: fit-content;
	}
</style>
