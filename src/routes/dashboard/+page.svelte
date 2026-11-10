<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import EmptyState from '$lib/components/ui/EmptyState.svelte';
	import ActivityStats from '$lib/components/ui/ActivityStats.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { todayIsoDate } from '$lib/utils/date';
	import {
		Calendar,
		Plus,
		Lightbulb,
		CalendarCheck,
		CheckCircle2,
		XCircle,
		Pencil,
		X
	} from 'lucide-svelte';
	import Logo from '$lib/components/ui/Logo.svelte';
	import { cn } from '$lib/utils/cn';
	import { fly } from 'svelte/transition';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let editingName = $state(false);
	// svelte-ignore state_referenced_locally
	let spaceNameValue = $state(data.couple.displayName || '');
	let hour = $state(new Date().getHours());

	function getGreeting(h: number): string {
		if (h >= 5 && h < 12) return 'Jó reggelt';
		if (h >= 12 && h < 18) return 'Jó napot';
		if (h >= 18 && h < 22) return 'Jó estét';
		return 'Szép álmokat';
	}

	let nameInput: HTMLInputElement | undefined = $state();
	let searchQuery = $state('');
	let statusFilter = $state<string | null>(null);
	let timeFilter = $state<'all' | 'past' | 'future'>('all');

	const today = todayIsoDate();

	onMount(() => {
		consumeToast();
		const interval = setInterval(
			() => {
				hour = new Date().getHours();
			},
			5 * 60 * 1000
		);
		return () => clearInterval(interval);
	});

	function startEditing() {
		spaceNameValue = data.couple.displayName || '';
		editingName = true;
		setTimeout(() => nameInput?.focus(), 0);
	}

	function cancelEditing() {
		editingName = false;
		spaceNameValue = data.couple.displayName || '';
	}

	const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> =
		{
			idea: { label: 'Ötlet', color: 'bg-status-idea-muted text-status-idea', icon: Lightbulb },
			planned: {
				label: 'Tervezve',
				color: 'bg-status-planned-muted text-status-planned',
				icon: CalendarCheck
			},
			completed: {
				label: 'Megvalósítva',
				color: 'bg-status-completed-muted text-status-completed',
				icon: CheckCircle2
			},
			cancelled: {
				label: 'Lemondva',
				color: 'bg-status-cancelled-muted text-status-cancelled',
				icon: XCircle
			}
		};

	function getStatus(date: { status: string }) {
		return statusConfig[date.status] ?? statusConfig.idea;
	}

	const filteredDates = $derived.by(() => {
		let result = data.dates;

		if (searchQuery.trim()) {
			const q = searchQuery.toLowerCase();
			result = result.filter((d) => d.title?.toLowerCase().includes(q));
		}

		if (statusFilter) {
			result = result.filter((d) => d.status === statusFilter);
		}

		if (timeFilter === 'past') {
			result = result.filter((d) => d.preferredDate < today);
		} else if (timeFilter === 'future') {
			result = result.filter((d) => d.preferredDate >= today);
		}

		return result;
	});

	function toggleStatus(status: string) {
		statusFilter = statusFilter === status ? null : status;
	}

	function clearFilters() {
		searchQuery = '';
		statusFilter = null;
		timeFilter = 'all';
	}

	const hasFilters = $derived(
		searchQuery.trim() !== '' || statusFilter !== null || timeFilter !== 'all'
	);

	const todayDate = $derived(new Date(today + 'T00:00:00'));
	const upcomingDates = $derived(
		data.dates
			.filter((d) => d.preferredDate && d.preferredDate >= today)
			.sort((a, b) => (a.preferredDate ?? '').localeCompare(b.preferredDate ?? ''))
	);
	const nextDate = $derived(upcomingDates[0] ?? null);
	const daysUntilNext = $derived.by(() => {
		if (!nextDate?.preferredDate) return null;
		const target = new Date(nextDate.preferredDate + 'T00:00:00');
		const diff = Math.round((target.getTime() - todayDate.getTime()) / 86400000);
		return diff >= 0 ? diff : null;
	});
</script>

<svelte:head>
	<title>Kezelőpult — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart />

	<div class="container">
		<div class="hero">
			{#if data.bannerUrl}
				<div class="banner">
					<img src={data.bannerUrl} alt="Borítókép" class="banner-img" />
					<div class="banner-fade"></div>
				</div>
			{/if}

			<div class="avatar-row">
				{#each data.participants as p}
					<div class="avatar-wrap">
						{#if p.avatarUrl}
							<img src={p.avatarUrl} alt={p.name || ''} class="avatar-img" />
						{:else}
							<div class="avatar-placeholder">
								{(p.name || '?')[0].toUpperCase()}
							</div>
						{/if}
					</div>
				{/each}
			</div>

			<header class="header">
				<div class="logo">
					<Logo size="sm" showText />
				</div>
			</header>

			<div class="welcome">
				<h1 class="title">{getGreeting(hour)}, {data.participantName || ' kedves'}!</h1>
				<div class="space-name-row">
					{#if editingName}
						<form
							method="POST"
							action="?/updateName"
							use:enhance={() => {
								return async ({ update }) => {
									editingName = false;
									await update();
									consumeToast();
								};
							}}
							class="space-name-form"
						>
							<input
								type="text"
								name="displayName"
								bind:this={nameInput}
								bind:value={spaceNameValue}
								class="space-name-input"
								placeholder={data.couple.name}
								maxlength={50}
							/>
							<AnimatedButton type="submit" variant="primary" size="sm">Mentés</AnimatedButton>
							<AnimatedButton type="button" variant="ghost" size="sm" onclick={cancelEditing}
								>Mégsem</AnimatedButton
							>
						</form>
					{:else}
						<p class="subtitle space-name-display">
							Ez a közös teretek: <strong>{data.couple.displayName || data.couple.name}</strong>
							<button
								type="button"
								class="edit-name-btn"
								onclick={startEditing}
								title="Név szerkesztése"
							>
								<Pencil class="h-3.5 w-3.5" />
							</button>
						</p>
					{/if}
				</div>
				<p class="subtitle">
					Tagok: {data.participants.map((p) => p.name).join(' & ')}
				</p>
			</div>
		</div>

		<ActivityStats
			totalDates={data.dates.length}
			completedDates={data.dates.filter((d) => d.status === 'completed').length}
			memories={data.memoryCount ?? 0}
			class="mb-6"
		/>

		{#if nextDate}
			<a href="/dashboard/dates/{nextDate.id}" class="next-date-card">
				<div class="next-date-content">
					<p class="next-date-eyebrow">Következő randi</p>
					<h2 class="next-date-title">{nextDate.title}</h2>
					<p class="next-date-meta">
						{#if nextDate.preferredDate}
							{new Date(nextDate.preferredDate).toLocaleDateString('hu-HU', {
								month: 'long',
								day: 'numeric',
								weekday: 'long'
							})}
						{/if}
						{#if nextDate.timeLabel}
							• {nextDate.timeLabel}
						{/if}
					</p>
					{#if daysUntilNext !== null}
						<span class="next-date-countdown">
							{daysUntilNext === 0
								? 'Ma!'
								: daysUntilNext === 1
									? 'Holnap'
									: `${daysUntilNext} nap múlva`}
						</span>
					{/if}
				</div>
				<span class="next-date-arrow">→</span>
			</a>
		{/if}

		<div class="section">
			<div class="section-header">
				<h2 class="section-title">
					<Calendar class="mr-2 h-5 w-5 text-blush-500" />
					Randik
				</h2>
				<AnimatedButton href="/plan" variant="primary" size="sm">
					<Plus class="h-4 w-4" />
					Új randi
				</AnimatedButton>
			</div>

			{#if data.dates.length > 0}
				<div class="filters-wrap">
					<AnimatedCard padding="sm">
						<div class="filters">
							<div class="search-bar">
								<input
									type="text"
									placeholder="Keresés név alapján..."
									bind:value={searchQuery}
									class="search-input"
								/>
								{#if searchQuery}
									<button type="button" class="search-clear" onclick={() => (searchQuery = '')}>
										<X class="h-4 w-4" />
									</button>
								{/if}
							</div>

							<div class="filter-row">
								<button
									type="button"
									class={cn('filter-chip', timeFilter === 'all' && 'active')}
									onclick={() => (timeFilter = 'all')}
								>
									Összes
								</button>
								<button
									type="button"
									class={cn('filter-chip', timeFilter === 'future' && 'active')}
									onclick={() => (timeFilter = timeFilter === 'future' ? 'all' : 'future')}
								>
									Jövőbeli
								</button>
								<button
									type="button"
									class={cn('filter-chip', timeFilter === 'past' && 'active')}
									onclick={() => (timeFilter = timeFilter === 'past' ? 'all' : 'past')}
								>
									Múltbeli
								</button>

								<span class="filter-divider"></span>

								{#each Object.entries(statusConfig) as [key, cfg] (key)}
									<button
										type="button"
										class={cn('filter-chip', statusFilter === key && 'active')}
										onclick={() => toggleStatus(key)}
									>
										{cfg.label}
									</button>
								{/each}

								{#if hasFilters}
									<button type="button" class="filter-clear" onclick={clearFilters}>
										<X class="h-3 w-3" />
										Törlés
									</button>
								{/if}
							</div>
						</div>
					</AnimatedCard>
				</div>
			{/if}

			{#if data.dates.length === 0}
				<EmptyState
					title="Még nincsenek randik"
					description="Tervezzétek meg az első közös programotokat, és kezdődjön a kaland."
				>
					<AnimatedButton href="/plan" variant="primary" size="sm"
						>Első randi tervezése ♥</AnimatedButton
					>
				</EmptyState>
			{:else}
				{#if filteredDates.length === 0}
					<AnimatedCard>
						<div class="empty">
							<p class="empty-text">Nincs találat a szűrőkre.</p>
							<AnimatedButton variant="ghost" size="sm" onclick={clearFilters}
								>Szűrők törlése</AnimatedButton
							>
						</div>
					</AnimatedCard>
				{:else}
					{#each filteredDates as date, i (date.id)}
						<a
							href="/dashboard/dates/{date.id}"
							class="date-link"
							in:fly={{ y: 12, duration: 300, delay: i * 40 }}
						>
							<AnimatedCard>
								<div class="date-card">
									<div class="date-header">
										<h3 class="date-title">{date.title}</h3>
										<span class="status-badge {getStatus(date).color}">
											{getStatus(date).label}
										</span>
									</div>
									<p class="date-info">
										{#if date.preferredDate}
											{new Date(date.preferredDate).toLocaleDateString('hu-HU', {
												year: 'numeric',
												month: 'long',
												day: 'numeric'
											})}
										{/if}
										{#if date.timeLabel}
											• {date.timeLabel}
										{/if}
									</p>
								</div>
							</AnimatedCard>
						</a>
					{/each}
				{/if}
			{/if}
		</div>
	</div>
</div>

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
		max-width: 600px;
		margin: 0 auto;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}

	.hero {
		position: relative;
		margin: 0 -1rem 2rem;
		padding-top: 0;
	}

	.banner {
		position: relative;
		width: 100%;
		height: 10rem;
		overflow: hidden;
		border-radius: 0 0 1.5rem 1.5rem;
	}

	.banner-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.banner-fade {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: 3rem;
		background: linear-gradient(transparent, var(--page-gradient, #fdf2f8));
	}

	.avatar-row {
		display: flex;
		justify-content: center;
		gap: 0;
		margin-top: -2rem;
		position: relative;
		z-index: 11;
	}

	.avatar-wrap {
		width: 4.5rem;
		height: 4.5rem;
		border-radius: 50%;
		overflow: hidden;
		border: 3px solid var(--surface, white);
		background: var(--surface);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
	}

	.avatar-wrap + .avatar-wrap {
		margin-left: -0.75rem;
	}

	.avatar-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.avatar-placeholder {
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--text-muted);
		background: var(--color-mist-100, #f1f5f9);
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.welcome {
		text-align: center;
		margin-bottom: 2rem;
	}

	.title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--text-primary);
		margin: 0 0 0.5rem;
	}

	.subtitle {
		font-size: 0.95rem;
		color: var(--text-secondary);
		margin: 0.25rem 0;
	}

	.space-name-row {
		min-height: 1.5rem;
	}

	.space-name-display {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.edit-name-btn {
		background: none;
		border: none;
		cursor: pointer;
		color: var(--text-muted);
		padding: 0.15rem;
		border-radius: 0.25rem;
		display: inline-flex;
		align-items: center;
		transition: color 0.2s;
		vertical-align: middle;
	}

	.edit-name-btn:hover {
		color: var(--accent);
	}

	.space-name-form {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		justify-content: center;
		flex-wrap: wrap;
	}

	.space-name-input {
		padding: 0.4rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		font-size: 0.95rem;
		background: var(--surface);
		color: var(--text-primary);
		text-align: center;
		max-width: 260px;
		flex: 1;
	}

	.space-name-input:focus {
		outline: none;
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.2);
	}

	.next-date-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.5rem;
		padding: 1.25rem 1.5rem;
		border-radius: 1.25rem;
		background: linear-gradient(135deg, var(--status-planned) 0%, var(--status-idea) 100%);
		color: white;
		text-decoration: none;
		box-shadow: var(--shadow-glow);
		transition:
			transform 0.2s ease,
			box-shadow 0.2s ease;
		overflow: hidden;
		position: relative;
	}

	.next-date-card::before {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.18), transparent 60%);
		pointer-events: none;
	}

	.next-date-card:hover {
		transform: translateY(-2px);
		box-shadow:
			0 0 0 1px rgba(232, 116, 158, 0.25),
			0 16px 40px rgba(232, 116, 158, 0.35);
	}

	.next-date-content {
		position: relative;
		z-index: 1;
		min-width: 0;
	}

	.next-date-eyebrow {
		font-size: 0.7rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.85;
		margin: 0 0 0.25rem;
	}

	.next-date-title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.5rem;
		font-weight: 600;
		margin: 0 0 0.25rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.next-date-meta {
		font-size: 0.85rem;
		opacity: 0.9;
		margin: 0;
	}

	.next-date-countdown {
		display: inline-block;
		margin-top: 0.5rem;
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.22);
		font-size: 0.75rem;
		font-weight: 600;
	}

	.next-date-arrow {
		position: relative;
		z-index: 1;
		font-size: 1.5rem;
		opacity: 0.9;
	}

	.section {
		margin-bottom: 2rem;
	}

	.filters-wrap {
		margin-bottom: 1rem;
	}

	.filters {
		display: flex;
		flex-direction: column;
		gap: 0.625rem;
	}

	.search-bar {
		position: relative;
	}

	.search-input {
		width: 100%;
		padding: 0.625rem 2.25rem 0.625rem 0.875rem;
		border: 1.5px solid var(--border);
		border-radius: 0.75rem;
		font-size: 0.875rem;
		background: var(--surface);
		color: var(--text-primary);
		outline: none;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
		box-sizing: border-box;
	}

	.search-input::placeholder {
		color: var(--text-muted);
	}

	.search-input:focus {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px rgba(232, 135, 158, 0.15);
	}

	.search-clear {
		position: absolute;
		right: 0.5rem;
		top: 50%;
		transform: translateY(-50%);
		background: none;
		border: none;
		cursor: pointer;
		color: var(--text-muted);
		padding: 0.25rem;
		border-radius: 0.25rem;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: color 0.15s;
	}

	.search-clear:hover {
		color: var(--accent);
	}

	.filter-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.375rem;
		align-items: center;
	}

	.filter-divider {
		width: 1px;
		height: 1rem;
		background: var(--border);
		margin: 0 0.125rem;
	}

	.filter-chip {
		padding: 0.3rem 0.7rem;
		border-radius: 1rem;
		border: 1.5px solid var(--border);
		background: var(--surface);
		color: var(--text-secondary);
		font-size: 0.75rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.15s;
		white-space: nowrap;
	}

	.filter-chip:hover {
		border-color: var(--accent);
		color: var(--accent);
	}

	.filter-chip.active {
		background: linear-gradient(135deg, #e8749e, #d1487c);
		color: white;
		border-color: transparent;
	}

	.filter-clear {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.3rem 0.6rem;
		border-radius: 1rem;
		border: none;
		background: none;
		color: var(--text-muted);
		font-size: 0.7rem;
		font-weight: 500;
		cursor: pointer;
		transition: color 0.15s;
	}

	.filter-clear:hover {
		color: var(--accent);
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}

	.section-title {
		font-family: 'Instrument Serif', Georgia, serif;
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0;
		display: flex;
		align-items: center;
	}

	.empty {
		text-align: center;
		padding: 2rem 1rem;
	}

	.empty-text {
		color: var(--text-muted);
		margin-bottom: 1rem;
	}

	.date-link {
		display: block;
		text-decoration: none;
		color: inherit;
		margin-bottom: 0.75rem;
		transition: transform 0.2s;
	}

	.date-link:hover {
		transform: translateY(-2px);
	}

	.date-card {
		padding: 0.5rem 0;
	}

	.date-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 0.25rem;
	}

	.date-title {
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0;
	}

	.status-badge {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.25rem 0.5rem;
		border-radius: 1rem;
		font-size: 0.7rem;
		font-weight: 500;
	}

	.date-info {
		font-size: 0.9rem;
		color: var(--text-secondary);
		margin: 0;
	}
</style>
