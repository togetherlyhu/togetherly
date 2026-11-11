<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import AvatarUpload from '$lib/components/upload/AvatarUpload.svelte';
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import ImageCropEditor from '$lib/components/upload/ImageCropEditor.svelte';
	import { addToQueue, uploadQueue } from '$lib/client/upload';
	import { consumeToast } from '$lib/utils/toast';
	import {
		ArrowLeft,
		Settings,
		User,
		Heart,
		Sparkles,
		Image as ImageIcon,
		Upload,
		Trash2
	} from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let name = $state(data.participant?.name ?? '');
	// svelte-ignore state_referenced_locally
	let coupleName = $state(data.couple?.displayName ?? data.couple?.name ?? '');
	let submitting = $state(false);
	let bannerFileInput: HTMLInputElement;
	let bannerEditorFile = $state<File | null>(null);
	let confirmBannerRemoval = $state(false);

	onMount(() => {
		consumeToast();
	});

	$effect(() => {
		if (form?.success && form?.field === 'name') {
			invalidateAll();
		}
		if (form?.success && form?.field === 'coupleName') {
			invalidateAll();
		}
		if (form?.success && form?.field === 'avatar') {
			invalidateAll();
		}
		if (form?.success && form?.field === 'banner') {
			invalidateAll();
			confirmBannerRemoval = false;
		}
	});

	function handleAvatarUpload(file: File) {
		const id = addToQueue(file, 'avatar');
		const unsub = uploadQueue.subscribe((queue) => {
			const item = queue.find((u) => u.id === id);
			if (item?.status === 'completed' && item.fileId) {
				const form = document.createElement('form');
				form.method = 'POST';
				form.action = '?/linkAvatarFile';
				form.innerHTML = `<input type="hidden" name="fileId" value="${item.fileId}" />`;
				document.body.appendChild(form);
				form.submit();
				unsub();
			}
		});
	}

	function handleAvatarRemove() {
		const form = document.createElement('form');
		form.method = 'POST';
		form.action = '?/unlinkAvatar';
		document.body.appendChild(form);
		form.submit();
	}

	function handlePartnerAvatarUpload(participantId: string) {
		return (file: File) => {
			const id = addToQueue(file, 'avatar');
			const unsub = uploadQueue.subscribe((queue) => {
				const item = queue.find((u) => u.id === id);
				if (item?.status === 'completed' && item.fileId) {
					const form = document.createElement('form');
					form.method = 'POST';
					form.action = '?/linkPartnerAvatar';
					form.innerHTML = `<input type="hidden" name="fileId" value="${item.fileId}" /><input type="hidden" name="participantId" value="${participantId}" />`;
					document.body.appendChild(form);
					form.submit();
					unsub();
				}
			});
		};
	}

	function handlePartnerAvatarRemove(participantId: string) {
		return () => {
			const form = document.createElement('form');
			form.method = 'POST';
			form.action = '?/unlinkPartnerAvatar';
			form.innerHTML = `<input type="hidden" name="participantId" value="${participantId}" />`;
			document.body.appendChild(form);
			form.submit();
		};
	}

	function handleBannerFileSelect(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;

		if (file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif')) {
			handleBannerUpload(file);
			input.value = '';
			return;
		}

		bannerEditorFile = file;
		input.value = '';
	}

	function handleBannerUpload(file: File) {
		bannerEditorFile = null;
		const id = addToQueue(file, 'couple_banner');
		const unsub = uploadQueue.subscribe((queue) => {
			const item = queue.find((u) => u.id === id);
			if (item?.status === 'completed' && item.fileId) {
				const form = document.createElement('form');
				form.method = 'POST';
				form.action = '?/linkBannerFile';
				form.innerHTML = `<input type="hidden" name="fileId" value="${item.fileId}" />`;
				document.body.appendChild(form);
				form.submit();
				unsub();
			}
		});
	}
</script>

<svelte:head>
	<title>Beállítások — Togetherly</title>
</svelte:head>

<div class="page">
	<div class="container">
		<Breadcrumb items={[{ label: 'Kezelőpult', href: '/dashboard' }, { label: 'Beállítások' }]} />
		<PageHeader title="Beállítások" subtitle="A közös teretek beállításai" />

		<div class="card-stack">
			<AnimatedCard>
				<div class="section-header">
					<Sparkles class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Togetherly Plus</h2>
				</div>
				{#if data.plus?.hasPlus}
					<div class="plus-overview">
						<div class="plus-badge">Plus aktív</div>
						<p class="plus-highlight">
							{data.plus.plan === 'yearly' ? 'Éves' : 'Havi'} csomag
							{#if data.plus.cancelAtPeriodEnd}
								· lemondva, aktív {data.plus.currentPeriodEnd ? new Date(data.plus.currentPeriodEnd).toLocaleDateString('hu-HU') : ''} dátumig
							{:else if data.plus.currentPeriodEnd}
								· következő számlázás {new Date(data.plus.currentPeriodEnd).toLocaleDateString('hu-HU')}
							{/if}
						</p>
						{#if data.plus.cancelAtPeriodEnd}
							<p class="plus-inactive">Lemondva — az előnyök a fizetett időszak végéig elérhetők.</p>
						{/if}
						<div class="plus-meta">
							<span>Állapot: <strong>{data.plus.status === 'active' ? 'Aktív' : data.plus.status}</strong></span>
							{#if data.plus.createdAt}
								<span>Előfizetés kezdete: <strong>{new Date(data.plus.createdAt).toLocaleDateString('hu-HU')}</strong></span>
							{/if}
							<span>Számlázási tulajdonos: <strong>{data.plus.billingOwnerName ?? '—'}</strong></span>
						</div>
						{#if !data.plus.isBillingOwner}
							<p class="avatar-hint">Az előfizetést a másik résztvevő kezeli; te élvezheted az előnyöket.</p>
						{/if}
					</div>
				{:else}
					<p class="plus-inactive">Jelenleg nincs aktív Togetherly Plus előfizetésetek.</p>
				{/if}
				<div class="billing-actions">
					<AnimatedButton href="/dashboard/billing" variant="primary">
						{data.plus?.hasPlus ? 'Előfizetés kezelése' : 'Togetherly Plus előfizetése'}
					</AnimatedButton>
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="section-header">
					<User class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Profilképek</h2>
				</div>
				<div class="avatars-grid">
					<div class="avatar-entry">
						<p class="avatar-label">{data.participant?.name || 'Te'}</p>
						<AvatarUpload
							fileId={data.avatarFileId}
							onupload={handleAvatarUpload}
							onremove={handleAvatarRemove}
						/>
						<p class="avatar-hint">Kattints a képre vagy húzd ide a fájlt</p>
					</div>
					{#each data.partnerParticipants as partner}
						<div class="avatar-entry">
							<p class="avatar-label">{partner.name}</p>
							<AvatarUpload
								fileId={partner.avatarFileId}
								onupload={handlePartnerAvatarUpload(partner.id)}
								onremove={handlePartnerAvatarRemove(partner.id)}
							/>
							<p class="avatar-hint">Kattints a képre vagy húzd ide a fájlt</p>
						</div>
					{/each}
				</div>
			</AnimatedCard>

			<AnimatedCard>
				<div class="section-header">
					<Heart class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Pár neve</h2>
				</div>
				<form method="POST" action="?/updateCoupleName" use:enhance class="settings-form">
					<div class="field">
						<input
							type="text"
							name="displayName"
							bind:value={coupleName}
							class="input"
							placeholder="Pár megjelenítési neve"
						/>
					</div>
					<AnimatedButton type="submit" variant="primary" size="sm">Mentés</AnimatedButton>
				</form>
			</AnimatedCard>

			<AnimatedCard>
				<div class="section-header">
					<User class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Neved</h2>
				</div>
				<form method="POST" action="?/updateName" use:enhance class="settings-form">
					<div class="field">
						<input
							type="text"
							name="name"
							bind:value={name}
							class="input"
							placeholder="A te neved"
						/>
					</div>
					<AnimatedButton type="submit" variant="primary" size="sm">Mentés</AnimatedButton>
				</form>
			</AnimatedCard>

			<AnimatedCard>
				<div class="section-header">
					<ImageIcon class="h-5 w-5 text-blush-500" />
					<h2 class="section-title">Pár banner</h2>
				</div>

				{#if data.bannerFileId}
					<div class="banner-preview">
						<ImagePreview
							fileId={data.bannerFileId}
							alt="Pár banner"
							variant="medium"
							class="banner-image"
							aspectRatio="16/9"
						/>
					</div>
				{/if}

				<input
					bind:this={bannerFileInput}
					type="file"
					accept="image/*"
					class="hidden"
					onchange={handleBannerFileSelect}
				/>

				<div class="banner-actions">
					<button type="button" class="banner-upload-btn" onclick={() => bannerFileInput?.click()}>
						<Upload class="h-4 w-4" />
						<span>{data.bannerFileId ? 'Banner cseréje' : 'Banner feltöltése'}</span>
					</button>
					{#if data.bannerFileId}
						<AnimatedButton
							type="button"
							variant="danger"
							size="sm"
							onclick={() => (confirmBannerRemoval = true)}
						>
							<Trash2 class="h-4 w-4" />
							<span>Banner eltávolítása</span>
						</AnimatedButton>
					{/if}
				</div>
			</AnimatedCard>
		</div>
	</div>
</div>

<Dialog
	open={bannerEditorFile !== null}
	title="Banner kivágása"
	description="Állítsd be a banner kivágását, forgatását és nagyítását feltöltés előtt."
	onClose={() => (bannerEditorFile = null)}
>
	{#if bannerEditorFile}
		<ImageCropEditor
			file={bannerEditorFile}
			onapply={handleBannerUpload}
			oncancel={() => (bannerEditorFile = null)}
		/>
	{/if}
</Dialog>

<Dialog
	open={confirmBannerRemoval}
	title="Banner eltávolítása"
	description="Biztosan eltávolítod a közös teretek bannerét? A kép a fájlok között megmarad."
	onClose={() => (confirmBannerRemoval = false)}
>
	<div class="flex flex-col gap-3 sm:flex-row">
		<AnimatedButton variant="secondary" onclick={() => (confirmBannerRemoval = false)} fullWidth>
			Mégsem
		</AnimatedButton>
		<form method="POST" action="?/unlinkBanner" use:enhance class="contents">
			<AnimatedButton type="submit" variant="danger" fullWidth>Igen, eltávolítom</AnimatedButton>
		</form>
	</div>
</Dialog>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 4rem 1rem 6rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 500px;
		margin: 0 auto;
	}

	.card-stack {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.section-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.section-title {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0;
	}

	.avatars-grid {
		display: flex;
		gap: 1.5rem;
		justify-content: center;
		flex-wrap: wrap;
	}

	.avatar-entry {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.avatar-label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-primary);
	}

	.avatar-hint {
		font-size: 0.75rem;
		color: var(--text-muted);
		text-align: center;
	}

	.settings-form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.input {
		width: 100%;
		padding: 0.75rem 1rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		font-size: 1rem;
		background: var(--surface);
		color: var(--text-primary);
		box-sizing: border-box;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}

	.input:focus {
		outline: none;
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.2);
	}

	.hidden {
		display: none;
	}

	.banner-preview {
		border-radius: 0.75rem;
		overflow: hidden;
		margin-bottom: 0.75rem;
	}

	:global(.banner-image) {
		width: 100%;
	}

	.banner-upload-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		padding: 0.75rem;
		border: 2px dashed var(--border);
		border-radius: 0.75rem;
		background: transparent;
		color: var(--text-secondary);
		font-size: 0.85rem;
		cursor: pointer;
		transition: all 0.2s;
	}

	.banner-upload-btn:hover {
		border-color: var(--accent);
		color: var(--accent);
		background: var(--accent-muted, rgba(232, 135, 158, 0.05));
	}

	.banner-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.banner-actions .banner-upload-btn {
		flex: 1;
	}

	.plus-overview {
		background: linear-gradient(135deg, rgba(232, 116, 158, 0.12), rgba(183, 110, 121, 0.12));
		border: 1px solid rgba(232, 116, 158, 0.35);
		border-radius: 0.75rem;
		padding: 1rem;
		margin-bottom: 0.75rem;
	}

	.plus-badge {
		display: inline-block;
		background: linear-gradient(135deg, #e8749e, #b76e79);
		color: #fff;
		font-size: 0.75rem;
		font-weight: 700;
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		margin-bottom: 0.5rem;
	}

	.plus-highlight {
		font-size: 1rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0 0 0.5rem;
	}

	.plus-meta {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.85rem;
		color: var(--text-secondary);
	}

	.plus-inactive {
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0 0 0.75rem;
	}

	.billing-actions {
		display: flex;
		justify-content: center;
		margin-top: 0.75rem;
	}
</style>
