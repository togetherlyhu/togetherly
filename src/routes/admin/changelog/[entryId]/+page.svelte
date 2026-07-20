<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import VersionBadge from '$lib/components/changelog/VersionBadge.svelte';
	import CategoryBadge from '$lib/components/changelog/CategoryBadge.svelte';
	import MarkdownRenderer from '$lib/components/changelog/MarkdownRenderer.svelte';
	import type { PageData } from './$types';
	import { Trash2, Pencil, Globe, FileEdit } from 'lucide-svelte';

	let { data }: { data: PageData } = $props();
	let showDeleteDialog = $state(false);
	let showDeleteDialogConfirm = $state(false);

	function formatDate(date: Date | null): string {
		if (!date) return '—';
		return new Date(date).toLocaleDateString('hu-HU', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>{data.entry.title} — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<a href="/admin/changelog" class="text-sm text-ink-400 hover:text-ink-600">← Vissza a listához</a>

	<h1 class="font-serif text-3xl text-ink-900">{data.entry.title}</h1>

	<div class="flex flex-wrap items-center gap-2">
		<VersionBadge version={data.entry.version} size="lg" />
		<CategoryBadge category={data.entry.category} icon={data.entry.icon} />
		{#if data.entry.status === 'published'}
			<span
				class="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700"
			>
				Publikus
			</span>
		{:else}
			<span
				class="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600"
			>
				Piszkozat
			</span>
		{/if}
		{#if data.entry.featured}
			<span
				class="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
			>
				⭐ Kiemelt
			</span>
		{/if}
	</div>

	<div class="grid gap-6 lg:grid-cols-3">
		<div class="lg:col-span-2 space-y-6">
			{#if data.entry.shortDescription}
				<AnimatedCard>
					<p class="text-sm leading-relaxed" style="color: var(--text-secondary)">
						{data.entry.shortDescription}
					</p>
				</AnimatedCard>
			{/if}

			{#if data.renderedContent}
				<AnimatedCard padding="lg">
					<MarkdownRenderer content={data.renderedContent} />
				</AnimatedCard>
			{/if}
		</div>

		<div class="space-y-6">
			<AnimatedCard>
				<h2 class="mb-3 font-serif text-lg text-ink-900">Részletek</h2>
				<dl class="space-y-2 text-sm">
					<div class="flex justify-between">
						<dt class="text-ink-400">Verzió</dt>
						<dd><VersionBadge version={data.entry.version} size="sm" /></dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-ink-400">Slug</dt>
						<dd class="font-mono text-xs text-ink-600">{data.entry.slug}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-ink-400">Létrehozva</dt>
						<dd class="text-ink-900">{formatDate(data.entry.createdAt)}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-ink-400">Utoljára módosítva</dt>
						<dd class="text-ink-900">{formatDate(data.entry.updatedAt)}</dd>
					</div>
					{#if data.entry.publishedAt}
						<div class="flex justify-between">
							<dt class="text-ink-400">Publikálva</dt>
							<dd class="text-ink-900">{formatDate(data.entry.publishedAt)}</dd>
						</div>
					{/if}
					{#if data.creatorName}
						<div class="flex justify-between">
							<dt class="text-ink-400">Létrehozta</dt>
							<dd class="text-ink-900">{data.creatorName}</dd>
						</div>
					{/if}
					<div class="flex justify-between">
						<dt class="text-ink-400">Értesítés</dt>
						<dd class="text-ink-900">{data.entry.notifyUsers ? 'Igen' : 'Nem'}</dd>
					</div>
					<div class="flex justify-between">
						<dt class="text-ink-400">Popup</dt>
						<dd class="text-ink-900">{data.entry.showPopup ? 'Igen' : 'Nem'}</dd>
					</div>
				</dl>
			</AnimatedCard>

			<AnimatedCard>
				<h2 class="mb-3 font-serif text-lg text-ink-900">Műveletek</h2>
				<div class="flex flex-col gap-3">
					<AnimatedButton
						href="/admin/changelog/{data.entry.id}/edit"
						variant="secondary"
						fullWidth
					>
						<Pencil class="h-4 w-4" />
						Szerkesztés
					</AnimatedButton>
					{#if data.entry.status === 'published'}
						<a
							href="/changelog/{data.entry.id}"
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium rounded-2xl bg-[var(--surface)] text-ink-900 shadow-card hover:shadow-glow border border-blush-200 transition-[transform,box-shadow,filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97]"
						>
							<Globe class="h-4 w-4" />
							Megtekintés élőben
						</a>
					{/if}
					<form method="POST" action="?/togglePublish" use:enhance class="contents">
						<AnimatedButton type="submit" variant="secondary" fullWidth>
							<FileEdit class="h-4 w-4" />
							{data.entry.status === 'published' ? 'Visszavonás' : 'Publikálás'}
						</AnimatedButton>
					</form>
					<AnimatedButton variant="danger" fullWidth onclick={() => (showDeleteDialog = true)}>
						<Trash2 class="h-4 w-4" />
						Törlés
					</AnimatedButton>
				</div>
			</AnimatedCard>
		</div>
	</div>
</div>

<Dialog
	open={showDeleteDialog}
	title="Bejegyzés törlése"
	description="Biztosan törlöd ezt a naplóbejegyzést? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialog = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialog = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<AnimatedButton
			variant="danger"
			fullWidth
			onclick={() => {
				showDeleteDialog = false;
				showDeleteDialogConfirm = true;
			}}
		>
			Törlés
		</AnimatedButton>
	</div>
</Dialog>

<Dialog
	open={showDeleteDialogConfirm}
	title="Végleges törlés"
	description="Véglegesen törlöd ezt a naplóbejegyzést? Ez a művelet nem vonható vissza."
	onClose={() => (showDeleteDialogConfirm = false)}
>
	<div class="flex gap-3">
		<AnimatedButton variant="secondary" onclick={() => (showDeleteDialogConfirm = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/deleteEntry" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, végleg törlöm</AnimatedButton>
		</form>
	</div>
</Dialog>
