<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AvatarUpload from '$lib/components/upload/AvatarUpload.svelte';
	import ImagePreview from '$lib/components/ui/ImagePreview.svelte';
	import { addToQueue, uploadQueue } from '$lib/client/upload';
	import { consumeToast } from '$lib/utils/toast';
	import { ArrowLeft, Settings, User, Heart, Image as ImageIcon, Upload } from 'lucide-svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	// svelte-ignore state_referenced_locally
	let name = $state(data.participant?.name ?? '');
	// svelte-ignore state_referenced_locally
	let coupleName = $state(data.couple?.displayName ?? data.couple?.name ?? '');
	let submitting = $state(false);
	let bannerFileInput: HTMLInputElement;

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
		input.value = '';
	}
</script>

<svelte:head>
	<title>Beállítások — Togetherly</title>
</svelte:head>

<div class="page">
	<div class="container">
		<header class="header">
			<a href="/dashboard" class="back-link">
				<ArrowLeft class="h-5 w-5" />
				Vissza
			</a>
		</header>

		<div class="title-section">
			<span
				class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blush-400 to-rosegold-500 text-white shadow-glow"
			>
				<Settings class="h-8 w-8" strokeWidth={2} />
			</span>
			<h1 class="title">Beállítások</h1>
		</div>

		<div class="card-stack">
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
					<AnimatedButton type="submit" variant="primary" size="sm">
						Mentés
					</AnimatedButton>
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
					<AnimatedButton type="submit" variant="primary" size="sm">
						Mentés
					</AnimatedButton>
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

				<button
					type="button"
					class="banner-upload-btn"
					onclick={() => bannerFileInput?.click()}
				>
					<Upload class="h-4 w-4" />
					<span>{data.bannerFileId ? 'Banner cseréje' : 'Banner feltöltése'}</span>
				</button>
			</AnimatedCard>
		</div>
	</div>
</div>

<style>
	.page {
		position: relative;
		min-height: 100vh;
		background: var(--page-gradient);
		padding: 2rem 1rem 5rem;
	}

	.container {
		position: relative;
		z-index: 10;
		max-width: 500px;
		margin: 0 auto;
	}

	.header {
		margin-bottom: 1.5rem;
	}

	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 0.9rem;
		transition: color 0.2s;
	}

	.back-link:hover {
		color: var(--text-primary);
	}

	.title-section {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0.75rem 0 0.25rem;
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
		color: var(--text-dim);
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
		transition: border-color 0.2s, box-shadow 0.2s;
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
</style>
