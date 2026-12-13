<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import {
		Bell,
		BellRing,
		BellOff,
		Trash2,
		ExternalLink,
		Clock,
		AlertTriangle,
		CheckCircle2
	} from 'lucide-svelte';
	import { onMount } from 'svelte';
	import { adminNotificationStore } from '$lib/stores/adminNotifications.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let deleteDialogOpen = $state(false);
	let deleteTarget = $state<string | null>(null);
	let deleteAllDialogOpen = $state(false);

	function severityVariant(severity: string) {
		switch (severity) {
			case 'CRITICAL':
				return 'critical';
			case 'ERROR':
				return 'error';
			case 'AUDIT':
				return 'audit';
			default:
				return 'info';
		}
	}

	function formatTime(date: Date | string) {
		const d = new Date(date);
		const now = new Date();
		const diffMs = now.getTime() - d.getTime();
		const diffMins = Math.floor(diffMs / 60000);
		const diffHours = Math.floor(diffMins / 60);
		const diffDays = Math.floor(diffHours / 24);

		if (diffMins < 1) return 'Most';
		if (diffMins < 60) return `${diffMins} perce`;
		if (diffHours < 24) return `${diffHours} órája`;
		if (diffDays < 7) return `${diffDays} napja`;
		return d.toLocaleDateString('hu-HU');
	}

	function updateFilter(key: string, value: string) {
		const url = new URL($page.url);
		if (value) url.searchParams.set(key, value);
		else url.searchParams.delete(key);
		goto(url.toString());
	}

	async function markRead(id: string) {
		if (await adminNotificationStore.markRead(id)) {
			toastStore.success('Értesítés olvasottként megjelölve.');
		} else {
			toastStore.error('Nem sikerült megjelölni az értesítést.');
			return;
		}
		await invalidateAll();
	}

	async function markAllRead() {
		if (await adminNotificationStore.markAllRead()) {
			toastStore.success('Minden értesítés olvasottként megjelölve.');
		} else {
			toastStore.error('Nem sikerült megjelölni az értesítéseket.');
			return;
		}
		await invalidateAll();
	}

	async function confirmDelete(id: string) {
		deleteTarget = id;
		deleteDialogOpen = true;
	}

	async function executeDelete() {
		if (deleteTarget) {
			const deleted = await adminNotificationStore.deleteNotification(deleteTarget);
			if (deleted) {
				deleteDialogOpen = false;
				deleteTarget = null;
				toastStore.success('Értesítés törölve.');
				await invalidateAll();
			} else {
				toastStore.error('Nem sikerült törölni az értesítést. Próbáld újra.');
			}
		}
	}

	function confirmDeleteAll() {
		deleteAllDialogOpen = true;
	}

	async function executeDeleteAll() {
		const deleted = await adminNotificationStore.deleteAllNotifications();
		if (deleted) {
			deleteAllDialogOpen = false;
			toastStore.success('Értesítések törölve.');
			await invalidateAll();
		} else {
			toastStore.error('Nem sikerült törölni az értesítéseket. Próbáld újra.');
		}
	}

	onMount(() => {
		adminNotificationStore.init();
	});
</script>

<svelte:head>
	<title>Értesítések — Admin — Togetherly</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex items-center justify-between">
		<h1 class="font-serif text-3xl text-text-primary">
			Értesítések
			{#if data.unreadCount > 0}
				<span class="unread-badge">{data.unreadCount}</span>
			{/if}
		</h1>
		<div class="flex items-center gap-2">
			{#if data.unreadCount > 0}
				<button class="action-btn read-all" onclick={markAllRead} aria-label="Összes elolvasva">
					Összes elolvasva
				</button>
			{/if}
			{#if data.notifications.length > 0}
				<button
					class="action-btn read-all danger-text"
					onclick={confirmDeleteAll}
					aria-label="Összes törlése"
				>
					Összes törlése
				</button>
			{/if}
		</div>
	</div>

	<AnimatedCard>
		<div class="flex flex-wrap items-center gap-3">
			<select
				class="filter-select"
				value={data.filters.severity}
				onchange={(e) => updateFilter('severity', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Összes súlyosság</option>
				<option value="CRITICAL">Kritikus</option>
				<option value="ERROR">Hiba</option>
				<option value="WARNING">Figyelmeztetés</option>
				<option value="INFO">Info</option>
				<option value="AUDIT">Audit</option>
			</select>
			<select
				class="filter-select"
				value={data.filters.type}
				onchange={(e) => updateFilter('type', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Összes típus</option>
				{#each data.types as type (type)}
					<option value={type}>{type}</option>
				{/each}
			</select>
			<select
				class="filter-select"
				value={data.filters.read}
				onchange={(e) => updateFilter('read', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Összes állapot</option>
				<option value="false">Olvasatlan</option>
				<option value="true">Olvasott</option>
			</select>
		</div>
	</AnimatedCard>

	{#if data.notifications.length === 0}
		<AnimatedCard>
			<div class="flex flex-col items-center gap-3 py-8 text-center">
				<BellOff class="h-10 w-10 text-text-muted" />
				<p class="text-text-muted">Nincsenek értesítések.</p>
			</div>
		</AnimatedCard>
	{:else}
		<div class="space-y-3">
			{#each data.notifications as notification (notification.id)}
				<div class="notification-card" class:unread={notification.read === 'false'}>
					<div class="notification-icon">
						{#if notification.severity === 'CRITICAL' || notification.severity === 'ERROR'}
							<AlertTriangle class="h-5 w-5 text-red-500" />
						{:else if notification.read === 'false'}
							<BellRing class="h-5 w-5 text-blue-500" />
						{:else}
							<Bell class="h-5 w-5 text-text-muted" />
						{/if}
					</div>

					<div class="notification-body">
						<div class="notification-header">
							<Badge
								variant={severityVariant(notification.severity)}
								label={notification.severity}
							/>
							<span class="notification-time">
								<Clock class="inline h-3 w-3" />
								{formatTime(notification.createdAt)}
							</span>
						</div>
						<h3 class="notification-title">{notification.title}</h3>
						<p class="notification-message">{notification.message}</p>
						<div class="notification-meta">
							{#if notification.userName}
								<span class="text-text-muted">{notification.userName}</span>
							{/if}
							{#if notification.route}
								<span class="text-text-muted">{notification.route}</span>
							{/if}
						</div>
					</div>

					<div class="notification-actions">
						{#if notification.read === 'false'}
							<button
								class="action-btn"
								onclick={() => markRead(notification.id)}
								aria-label="Elolvasva jelölés"
							>
								<CheckCircle2 class="h-4 w-4" />
							</button>
						{/if}
						{#if notification.logId}
							<a
								href="/admin/logs?logId={notification.logId}"
								class="action-btn"
								aria-label="Napló megtekintése"
							>
								<ExternalLink class="h-4 w-4" />
							</a>
						{/if}
						<button
							class="action-btn danger"
							onclick={() => confirmDelete(notification.id)}
							aria-label="Törlés"
						>
							<Trash2 class="h-4 w-4" />
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<Dialog
	open={deleteDialogOpen}
	title="Értesítés törlése"
	description="Biztosan törlöd ezt az értesítést?"
	onClose={() => {
		deleteDialogOpen = false;
		deleteTarget = null;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				deleteDialogOpen = false;
				deleteTarget = null;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<AnimatedButton variant="danger" fullWidth onclick={executeDelete}>Törlés</AnimatedButton>
	</div>
</Dialog>

<Dialog
	open={deleteAllDialogOpen}
	title="Összes értesítés törlése"
	description="Biztosan törlöd az összes értesítést? Ez a művelet nem vonható vissza, és az olvasatlan állapot is törlődik."
	onClose={() => {
		deleteAllDialogOpen = false;
	}}
>
	<div class="flex gap-3">
		<AnimatedButton
			variant="secondary"
			onclick={() => {
				deleteAllDialogOpen = false;
			}}
			fullWidth
		>
			Mégsem
		</AnimatedButton>
		<AnimatedButton variant="danger" fullWidth onclick={executeDeleteAll}
			>Összes törlése</AnimatedButton
		>
	</div>
</Dialog>

<style>
	.filter-select {
		padding: 0.5rem 0.75rem;
		border-radius: 10px;
		border: 1px solid var(--border-subtle);
		background: var(--surface-1);
		font-size: 0.8rem;
		color: var(--text-primary);
		cursor: pointer;
	}
	.filter-select:focus {
		border-color: var(--accent);
		outline: none;
	}

	.unread-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 24px;
		height: 24px;
		padding: 0 6px;
		margin-left: 0.5rem;
		border-radius: 12px;
		background: var(--color-status-cancelled);
		color: white;
		font-size: 0.75rem;
		font-weight: 700;
		vertical-align: middle;
	}

	.notification-card {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem 1.25rem;
		border-radius: 16px;
		background: var(--surface);
		backdrop-filter: blur(12px);
		border: 1px solid var(--border);
		transition: all 0.2s;
	}

	.notification-card.unread {
		background: var(--surface);
		border-color: var(--border);
		box-shadow: 0 0 0 1px rgba(var(--accent), 0.1);
	}

	.notification-icon {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--border-muted);
	}

	.notification-body {
		flex: 1;
		min-width: 0;
	}

	.notification-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.25rem;
	}

	.notification-time {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.7rem;
		color: var(--text-muted);
	}

	.notification-title {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-primary);
	}

	.notification-message {
		font-size: 0.85rem;
		color: var(--text-secondary);
		margin-top: 0.125rem;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		line-clamp: 2;
		overflow: hidden;
	}

	.notification-meta {
		display: flex;
		gap: 0.75rem;
		margin-top: 0.375rem;
		font-size: 0.7rem;
	}

	.notification-actions {
		display: flex;
		gap: 0.25rem;
		flex-shrink: 0;
	}

	.action-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border: none;
		border-radius: 8px;
		background: transparent;
		cursor: pointer;
		transition: all 0.2s;
		text-decoration: none;
	}

	.action-btn:hover {
		background: var(--border-muted);
		color: var(--text-primary);
	}

	.action-btn.danger:hover {
		background: var(--color-status-cancelled-muted);
		color: var(--color-status-cancelled);
	}

	.action-btn.read-all {
		width: auto;
		padding: 0 0.75rem;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-secondary);
	}

	.action-btn.read-all.danger-text {
		color: var(--color-status-cancelled);
	}

	.action-btn.read-all.danger-text:hover {
		background: var(--color-status-cancelled-muted);
		color: var(--color-status-cancelled);
	}
</style>
