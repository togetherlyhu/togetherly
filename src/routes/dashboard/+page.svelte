<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import {
		CalendarDays,
		Camera,
		CheckCircle2,
		ChevronRight,
		Heart,
		Lightbulb,
		Pencil,
		Plus,
		Sparkles,
		X
	} from 'lucide-svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import { christmas } from '$lib/stores/christmas.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { todayIsoDate } from '$lib/utils/date';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let editingName = $state(false);
	let nameInput: HTMLInputElement | undefined = $state();
	// svelte-ignore state_referenced_locally
	let spaceNameValue = $state(data.couple.displayName || '');
	const today = todayIsoDate();

	const nextDate = $derived(
		data.dates
			.filter((date) => date.status === 'planned' && date.preferredDate >= today)
			.sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))[0] ?? null
	);
	const daysUntilNext = $derived(
		nextDate
			? Math.round(
					(new Date(`${nextDate.preferredDate}T00:00:00`).getTime() -
						new Date(`${today}T00:00:00`).getTime()) /
						86400000
				)
			: null
	);
	const ideaCount = $derived(data.dates.filter((date) => date.status === 'idea').length);
	const plannedCount = $derived(data.dates.filter((date) => date.status === 'planned').length);
	const completedCount = $derived(data.dates.filter((date) => date.status === 'completed').length);

	onMount(() => {
		consumeToast();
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

	function formatDate(date: Date): string {
		return new Date(date).toLocaleDateString('hu-HU', {
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<svelte:head>
	<title>Kezdőlap — Togetherly</title>
</svelte:head>

<div class="page min-h-screen px-4 pb-28 pt-6 md:px-6 md:pb-10">
	<div class="mx-auto max-w-5xl">
		<section class="dashboard-banner" aria-label="Közös teretek">
			{#if data.bannerUrl}
				<img src={data.bannerUrl} alt="" class="dashboard-banner-image" />
			{:else}
				<div class="dashboard-banner-fallback" aria-hidden="true">
					<span class="banner-orb banner-orb-one"></span>
					<span class="banner-orb banner-orb-two"></span>
					<Sparkles class="banner-sparkle banner-sparkle-one" />
					<Heart class="banner-sparkle banner-sparkle-two" />
				</div>
			{/if}
			<div class="dashboard-banner-shade"></div>
			<a href="/dashboard/settings" class="banner-edit" aria-label="Borítókép beállítása">
				<Camera class="h-4 w-4" />
				<span>{data.bannerUrl ? 'Borítókép cseréje' : 'Borítókép hozzáadása'}</span>
			</a>
			<div class="dashboard-banner-content">
				<div class="banner-avatars" aria-label="A közös tér tagjai">
					{#each data.participants as participant (participant.id)}
						{#if participant.avatarUrl}
							<img src={participant.avatarUrl} alt={participant.name || 'Tag'} />
						{:else}
							<span class="banner-avatar-placeholder" aria-label={participant.name || 'Tag'}>
								{(participant.name || '?')[0].toUpperCase()}
							</span>
						{/if}
					{/each}
				</div>
				<div class="banner-heading">
					{#if editingName}
						<form
							method="POST"
							action="?/updateName"
							class="banner-name-form"
							use:enhance={() => {
								return async ({ result, update }) => {
									editingName = false;
									if (result.type === 'failure') {
										toastStore.error(
											typeof result.data?.error === 'string'
												? result.data.error
												: 'Nem sikerült menteni a közös nevet.'
										);
									}
									await update();
									consumeToast();
								};
							}}
						>
							<input
								type="text"
								name="displayName"
								bind:this={nameInput}
								bind:value={spaceNameValue}
								placeholder={data.couple.name}
								maxlength="50"
								aria-label="Közös név"
							/>
							<AnimatedButton type="submit" size="sm">Mentés</AnimatedButton>
							<AnimatedButton
								type="button"
								variant="ghost"
								size="sm"
								class="banner-cancel"
								onclick={cancelEditing}
							>
								<X class="h-4 w-4" />
								Mégsem
							</AnimatedButton>
						</form>
					{:else}
						<div class="banner-title-row">
							<h1>{data.couple.displayName || 'Közös teretek'}</h1>
							<button
								type="button"
								class="banner-name-edit"
								onclick={startEditing}
								aria-label="Közös név szerkesztése"
							>
								<Pencil class="h-4 w-4" />
							</button>
						</div>
					{/if}
					<p>{data.participants.map((participant) => participant.name || 'Tag').join(' · ')}</p>
				</div>
			</div>
		</section>

		{#if nextDate}
			<a
				href="/dashboard/dates/{nextDate.id}"
				class="mb-6 block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard>
					<div class="flex flex-wrap items-center justify-between gap-4">
						<div class="min-w-0">
							<p class="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">
								Következő közös program
							</p>
							<h2 class="truncate text-xl font-semibold text-text-primary">
								{nextDate.title || 'Közös program'}
							</h2>
							<p class="mt-1 text-sm text-text-secondary">
								{new Date(`${nextDate.preferredDate}T00:00:00`).toLocaleDateString('hu-HU', {
									weekday: 'long',
									month: 'long',
									day: 'numeric'
								})}
								{#if nextDate.timeLabel}
									· {nextDate.timeLabel}
								{/if}
							</p>
						</div>
						<div class="flex items-center gap-3">
							{#if daysUntilNext !== null}
								<span
									class="rounded-full bg-accent-muted px-3 py-1 text-sm font-medium text-accent"
								>
									{daysUntilNext === 0
										? 'Ma'
										: daysUntilNext === 1
											? 'Holnap'
											: `${daysUntilNext} nap múlva`}
								</span>
							{/if}
							<ChevronRight class="h-5 w-5 text-text-secondary" />
						</div>
					</div>
				</AnimatedCard>
			</a>
		{:else}
			<AnimatedCard class="mb-6">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h2 class="font-semibold text-text-primary">Még nincs közelgő program</h2>
						<p class="mt-1 text-sm text-text-secondary">
							Találjatok ki valamit, amit együtt várhattok.
						</p>
					</div>
					<AnimatedButton href="/plan" size="sm">
						<Plus class="h-4 w-4" />
						Új terv
					</AnimatedButton>
				</div>
			</AnimatedCard>
		{/if}

		<section class="mb-6 grid gap-3 sm:grid-cols-3" aria-label="Közös összefoglaló">
			<a
				href="/dashboard/plans?view=ideas"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-stat stat-idea">
					<div class="stat-content">
						<span class="stat-icon">
							<Lightbulb class="h-5 w-5" />
						</span>
						<span class="stat-copy">
							<span class="stat-label">Randiötletek</span>
							<strong>{ideaCount}</strong>
							<span class="stat-note">Amiből közös terv lehet</span>
						</span>
					</div>
				</AnimatedCard>
			</a>
			<a
				href="/dashboard/plans?view=upcoming"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-stat stat-planned">
					<div class="stat-content">
						<span class="stat-icon">
							<CalendarDays class="h-5 w-5" />
						</span>
						<span class="stat-copy">
							<span class="stat-label">Közös tervek</span>
							<strong>{plannedCount}</strong>
							<span class="stat-note">Program a naptárban</span>
						</span>
					</div>
				</AnimatedCard>
			</a>
			<a
				href="/dashboard/plans?view=completed"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-stat stat-completed">
					<div class="stat-content">
						<span class="stat-icon">
							<CheckCircle2 class="h-5 w-5" />
						</span>
						<span class="stat-copy">
							<span class="stat-label">Megvalósítva</span>
							<strong>{completedCount}</strong>
							<span class="stat-note">Emlékek, amiket megéltetek</span>
						</span>
					</div>
				</AnimatedCard>
			</a>
		</section>

		<section class="mb-6 grid gap-3 sm:grid-cols-3" aria-label="Közös területek">
			<a
				href="/dashboard/plans"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-feature feature-plans">
					<div class="feature-card-top">
						<span class="feature-card-icon"><CalendarDays class="h-6 w-6" /></span>
						<ChevronRight class="feature-card-arrow h-5 w-5" />
					</div>
					<h2>Közös tervek</h2>
					<p>Ötletek, programok és a közös naptár.</p>
					<span class="feature-card-link"
						>Terveitek megnyitása <span aria-hidden="true">→</span></span
					>
				</AnimatedCard>
			</a>
			<a
				href="/dashboard/gallery"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-feature feature-gallery">
					<div class="feature-card-top">
						<span class="feature-card-icon"><Camera class="h-6 w-6" /></span>
						<ChevronRight class="feature-card-arrow h-5 w-5" />
					</div>
					<h2>Galéria</h2>
					<p>{data.galleryCount} fájl a galériában.</p>
					<span class="feature-card-link">Emlékek megnyitása <span aria-hidden="true">→</span></span
					>
				</AnimatedCard>
			</a>
			<a
				href="/dashboard/together"
				class="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-feature feature-together">
					<div class="feature-card-top">
						<span class="feature-card-icon"><Heart class="h-6 w-6" /></span>
						<ChevronRight class="feature-card-arrow h-5 w-5" />
					</div>
					<h2>Együtt</h2>
					<p>Kihívások, üzenetek és apró meglepetések.</p>
					<span class="feature-card-link">Közös élmények <span aria-hidden="true">→</span></span>
				</AnimatedCard>
			</a>
		</section>

		{#if christmas.active}
			<a
				href="/dashboard/together"
				class="mb-6 block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
			>
				<AnimatedCard class="dashboard-feature seasonal-feature">
					<div class="seasonal-icon"><Sparkles class="h-6 w-6" /></div>
					<div class="seasonal-copy">
						<p class="seasonal-eyebrow">Különleges időszak</p>
						<h2>Karácsonyi élmények</h2>
						<p>Advent, közös fa és ünnepi emlékek.</p>
					</div>
					<ChevronRight class="feature-card-arrow h-5 w-5" />
				</AnimatedCard>
			</a>
		{/if}

		<div class="grid gap-4 lg:grid-cols-2">
			<section aria-labelledby="recent-memory-heading">
				<div class="mb-3 flex items-center justify-between">
					<h2 id="recent-memory-heading" class="font-semibold text-text-primary">
						Legutóbbi emlékek
					</h2>
					<a href="/dashboard/gallery" class="text-sm font-medium text-accent hover:underline"
						>Galéria <span aria-hidden="true">→</span></a
					>
				</div>
				{#if data.recentMedia.length}
					<div class="grid gap-2">
						{#each data.recentMedia as media (media.id)}
							<a
								href="/dashboard/gallery"
								class="recent-memory-item block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
							>
								<AnimatedCard padding="sm">
									<div class="flex items-center gap-3">
										{#if media.previewUrl}
											<img
												src={media.previewUrl}
												alt={media.dateTitle || media.originalName}
												class="h-16 w-16 shrink-0 rounded-xl bg-surface-2 object-cover"
											/>
										{:else}
											<span
												class="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-surface-2 text-text-secondary"
											>
												<Camera class="h-6 w-6" />
											</span>
										{/if}
										<span class="min-w-0">
											<strong class="block truncate text-sm text-text-primary">
												{media.dateTitle || media.originalName}
											</strong>
											<span class="mt-1 block text-xs text-text-secondary">
												{media.uploaderName || 'Egyikőtök'} · {formatDate(media.createdAt)}
											</span>
										</span>
									</div>
								</AnimatedCard>
							</a>
						{/each}
					</div>
				{:else}
					<AnimatedCard>
						<p class="text-sm text-text-secondary">A feltöltött közös fotók itt jelennek meg.</p>
						<AnimatedButton href="/dashboard/gallery" variant="ghost" size="sm" class="mt-2">
							Galéria megnyitása
						</AnimatedButton>
					</AnimatedCard>
				{/if}
			</section>

			<section aria-labelledby="recent-activity-heading">
				<div class="mb-3 flex items-center justify-between">
					<h2 id="recent-activity-heading" class="font-semibold text-text-primary">
						Legutóbbi aktivitás
					</h2>
					<a href="/dashboard/plans" class="text-sm font-medium text-accent hover:underline"
						>Tervek <span aria-hidden="true">→</span></a
					>
				</div>
				<AnimatedCard padding="sm">
					{#if data.recentActivity.length}
						<ul class="divide-y divide-border-subtle">
							{#each data.recentActivity as activity (activity.id)}
								<li>
									<a
										href={activity.href}
										class="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
									>
										<span class="min-w-0">
											<strong class="text-sm font-medium text-text-primary"
												>{activity.actorName}</strong
											>
											<span class="text-sm text-text-secondary"> {activity.description}</span>
											<span class="block truncate text-xs text-text-secondary"
												>{activity.title}</span
											>
										</span>
										<time
											class="shrink-0 text-xs text-text-secondary"
											datetime={activity.createdAt.toISOString()}
										>
											{formatDate(activity.createdAt)}
										</time>
									</a>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="py-2 text-sm text-text-secondary">
							A közös programok és feltöltések itt jelennek meg.
						</p>
					{/if}
				</AnimatedCard>
			</section>
		</div>
	</div>
</div>

<style>
	.dashboard-banner {
		position: relative;
		isolation: isolate;
		min-height: clamp(17rem, 30vw, 23rem);
		margin-bottom: 1.5rem;
		overflow: hidden;
		border: 1px solid var(--border-subtle);
		border-radius: 1.75rem;
		background:
			radial-gradient(circle at 78% 16%, rgba(255, 255, 255, 0.18), transparent 25%),
			linear-gradient(125deg, #34273e 0%, #74485f 48%, #c66f88 100%);
		box-shadow: 0 20px 55px rgba(40, 26, 42, 0.2);
	}

	.dashboard-banner-image,
	.dashboard-banner-fallback,
	.dashboard-banner-shade {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.dashboard-banner-image {
		object-fit: cover;
		object-position: center 48%;
	}

	.dashboard-banner-fallback {
		overflow: hidden;
		background:
			radial-gradient(ellipse at 75% 20%, rgba(255, 230, 213, 0.28), transparent 25%),
			linear-gradient(125deg, #34273e 0%, #74485f 48%, #c66f88 100%);
	}

	.banner-orb {
		position: absolute;
		display: block;
		border: 1px solid rgba(255, 255, 255, 0.18);
		border-radius: 50%;
	}

	.banner-orb-one {
		top: -7rem;
		right: 8%;
		width: 23rem;
		height: 23rem;
		background: radial-gradient(circle at 36% 35%, rgba(255, 255, 255, 0.2), transparent 68%);
	}

	.banner-orb-two {
		right: 25%;
		bottom: -13rem;
		width: 27rem;
		height: 27rem;
		background: rgba(255, 255, 255, 0.04);
	}

	:global(.banner-sparkle) {
		position: absolute;
		width: 1.4rem;
		height: 1.4rem;
		color: rgba(255, 245, 232, 0.72);
	}

	:global(.banner-sparkle-one) {
		top: 27%;
		right: 33%;
	}

	:global(.banner-sparkle-two) {
		top: 47%;
		right: 13%;
		width: 2rem;
		height: 2rem;
	}

	.dashboard-banner-shade {
		background: linear-gradient(
			90deg,
			rgba(17, 15, 23, 0.72) 0%,
			rgba(17, 15, 23, 0.4) 45%,
			rgba(17, 15, 23, 0.08) 100%
		);
	}

	.banner-edit {
		position: absolute;
		top: 1rem;
		right: 1rem;
		z-index: 1;
		display: inline-flex;
		min-height: 2.5rem;
		align-items: center;
		gap: 0.5rem;
		border: 1px solid rgba(255, 255, 255, 0.42);
		border-radius: 999px;
		padding: 0.45rem 0.85rem;
		background: rgba(20, 18, 26, 0.32);
		color: white;
		font-size: 0.78rem;
		font-weight: 600;
		text-decoration: none;
		backdrop-filter: blur(12px);
		transition:
			background 160ms ease,
			transform 160ms ease;
	}

	.banner-edit:hover {
		transform: translateY(-1px);
		background: rgba(20, 18, 26, 0.55);
	}

	.dashboard-banner-content {
		position: absolute;
		right: 1.5rem;
		bottom: 1.5rem;
		left: 1.75rem;
		z-index: 1;
		display: flex;
		align-items: flex-end;
		gap: 1rem;
	}

	.banner-avatars {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		padding-bottom: 0.2rem;
	}

	.banner-avatars img,
	.banner-avatar-placeholder {
		display: grid;
		width: 3.75rem;
		height: 3.75rem;
		place-items: center;
		border: 3px solid rgba(255, 255, 255, 0.88);
		border-radius: 50%;
		background: var(--accent);
		color: white;
		object-fit: cover;
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
	}

	.banner-avatars > :not(:first-child) {
		margin-left: -0.85rem;
	}

	.banner-heading {
		min-width: 0;
	}

	.banner-title-row {
		display: flex;
		align-items: center;
		gap: 0.55rem;
	}

	.banner-title-row h1 {
		margin: 0;
		color: white;
		font-size: clamp(2rem, 4.5vw, 3.5rem);
		font-weight: 700;
		letter-spacing: -0.045em;
		line-height: 1.06;
		text-shadow: 0 2px 18px rgba(0, 0, 0, 0.24);
	}

	.banner-heading > p {
		margin: 0.45rem 0 0;
		color: rgba(255, 255, 255, 0.86);
		font-size: 0.95rem;
		font-weight: 500;
	}

	.banner-name-edit {
		display: grid;
		width: 2.25rem;
		height: 2.25rem;
		flex: 0 0 auto;
		place-items: center;
		border: 1px solid rgba(255, 255, 255, 0.4);
		border-radius: 50%;
		background: rgba(20, 18, 26, 0.28);
		color: white;
		cursor: pointer;
	}

	.banner-name-form {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.banner-name-form input {
		min-height: 2.5rem;
		width: min(18rem, 55vw);
		border: 1px solid rgba(255, 255, 255, 0.6);
		border-radius: 0.75rem;
		padding: 0.5rem 0.75rem;
		background: rgba(20, 18, 26, 0.36);
		color: white;
	}

	.banner-name-form input::placeholder {
		color: rgba(255, 255, 255, 0.68);
	}

	:global(.banner-cancel) {
		color: white !important;
	}

	:global(.dashboard-stat) {
		position: relative;
		min-height: 9.5rem;
		overflow: hidden;
		border-color: transparent;
		transition:
			transform 180ms ease,
			box-shadow 180ms ease;
	}

	:global(.dashboard-stat)::after {
		position: absolute;
		right: -2rem;
		bottom: -4rem;
		width: 9rem;
		height: 9rem;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.34);
		content: '';
		pointer-events: none;
	}

	:global(.dark) :global(.dashboard-stat)::after,
	:global(.dark) :global(.dashboard-feature)::after {
		opacity: 0.16;
	}

	:global(.stat-idea) {
		background: linear-gradient(135deg, var(--status-idea-muted), var(--surface-1) 95%);
	}

	:global(.stat-planned) {
		background: linear-gradient(135deg, var(--status-planned-muted), var(--surface-1) 95%);
	}

	:global(.stat-completed) {
		background: linear-gradient(135deg, var(--status-completed-muted), var(--surface-1) 95%);
	}

	.stat-content {
		position: relative;
		z-index: 1;
		display: flex;
		min-height: 6rem;
		align-items: center;
		gap: 1rem;
	}

	.stat-icon {
		display: grid;
		width: 3.25rem;
		height: 3.25rem;
		flex: 0 0 auto;
		place-items: center;
		border: 1px solid rgba(255, 255, 255, 0.68);
		border-radius: 1.15rem;
		background: rgba(255, 255, 255, 0.58);
		color: var(--accent);
		box-shadow: 0 6px 18px rgba(50, 42, 52, 0.08);
	}

	:global(.stat-planned) .stat-icon {
		color: var(--status-planned);
	}

	:global(.stat-completed) .stat-icon {
		color: var(--status-completed);
	}

	.stat-copy {
		display: grid;
		gap: 0.1rem;
	}

	.stat-label {
		color: var(--text-secondary);
		font-size: 0.78rem;
		font-weight: 600;
	}

	.stat-copy strong {
		color: var(--text-primary);
		font-size: 2rem;
		font-weight: 700;
		line-height: 1.05;
	}

	.stat-note {
		color: var(--text-secondary);
		font-size: 0.72rem;
	}

	:global(.dashboard-feature) {
		position: relative;
		display: flex;
		min-height: 12.5rem;
		flex-direction: column;
		align-items: flex-start;
		overflow: hidden;
		border-color: var(--border-subtle);
		transition:
			transform 180ms ease,
			box-shadow 180ms ease;
	}

	:global(.dashboard-feature)::after {
		position: absolute;
		top: -3.2rem;
		right: -2.7rem;
		width: 9rem;
		height: 9rem;
		border: 1px solid rgba(255, 255, 255, 0.44);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.2);
		content: '';
		pointer-events: none;
	}

	:global(.dashboard-feature:hover) {
		transform: translateY(-3px);
		box-shadow: 0 16px 34px rgba(43, 35, 44, 0.12);
	}

	:global(.feature-plans) {
		background: linear-gradient(145deg, var(--status-planned-muted), var(--surface-1) 82%);
	}

	:global(.feature-gallery) {
		background: linear-gradient(145deg, var(--accent-muted), var(--surface-1) 82%);
	}

	:global(.feature-together) {
		background: linear-gradient(145deg, var(--status-completed-muted), var(--surface-1) 82%);
	}

	.feature-card-top {
		position: relative;
		z-index: 1;
		display: flex;
		width: 100%;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 0.8rem;
	}

	.feature-card-icon,
	.seasonal-icon {
		display: grid;
		width: 3rem;
		height: 3rem;
		place-items: center;
		border: 1px solid rgba(255, 255, 255, 0.66);
		border-radius: 1rem;
		background: rgba(255, 255, 255, 0.52);
		color: var(--status-planned);
	}

	:global(.dark) .stat-icon,
	:global(.dark) .feature-card-icon {
		border-color: var(--border-strong);
		background: var(--surface-3);
	}

	:global(.feature-gallery) .feature-card-icon {
		color: var(--accent);
	}

	:global(.feature-together) .feature-card-icon {
		color: var(--status-completed);
	}

	:global(.feature-card-arrow) {
		position: relative;
		z-index: 1;
		color: var(--text-secondary);
		transition: transform 180ms ease;
	}

	:global(.dashboard-feature:hover) :global(.feature-card-arrow) {
		transform: translateX(3px);
	}

	:global(.dashboard-feature) h2 {
		position: relative;
		z-index: 1;
		margin: 0;
		color: var(--text-primary);
		font-size: 1.05rem;
		font-weight: 700;
	}

	:global(.seasonal-feature) h2 {
		color: #342f2b;
	}

	:global(.dashboard-feature > p) {
		position: relative;
		z-index: 1;
		margin: 0.35rem 0 0.85rem;
		color: var(--text-secondary);
		font-size: 0.82rem;
		line-height: 1.45;
	}

	:global(.seasonal-feature) :global(.feature-card-arrow) {
		color: #625e54;
	}

	.feature-card-link {
		position: relative;
		z-index: 1;
		margin-top: auto;
		color: var(--accent);
		font-size: 0.75rem;
		font-weight: 650;
	}

	:global(.seasonal-feature) {
		min-height: 7rem;
		flex-direction: row;
		align-items: center;
		gap: 1rem;
		background: linear-gradient(100deg, #f8ebd9, #fff8f1 58%, #e8f0e8);
	}

	:global(.seasonal-feature)::after {
		top: -4.7rem;
		right: 10%;
		width: 12rem;
		height: 12rem;
	}

	.seasonal-icon {
		position: relative;
		z-index: 1;
		flex: 0 0 auto;
		color: #a36b34;
	}

	.seasonal-copy {
		position: relative;
		z-index: 1;
		flex: 1;
	}

	.seasonal-eyebrow {
		margin: 0 0 0.15rem;
		color: #926b49;
		font-size: 0.67rem;
		font-weight: 700;
		letter-spacing: 0.07em;
		text-transform: uppercase;
	}

	.seasonal-copy > p:last-child {
		margin: 0.25rem 0 0;
		color: #625e54;
		font-size: 0.8rem;
	}

	@media (max-width: 640px) {
		.dashboard-banner {
			min-height: 17rem;
			border-radius: 1.3rem;
		}

		.dashboard-banner-content {
			right: 1rem;
			bottom: 1.1rem;
			left: 1rem;
			align-items: flex-end;
			gap: 0.75rem;
		}

		.banner-avatars img,
		.banner-avatar-placeholder {
			width: 3rem;
			height: 3rem;
		}

		.banner-title-row h1 {
			font-size: clamp(1.7rem, 8vw, 2.4rem);
		}

		.banner-heading > p {
			font-size: 0.8rem;
		}

		.banner-edit {
			top: 0.75rem;
			right: 0.75rem;
			min-height: 2.2rem;
			padding-inline: 0.65rem;
			font-size: 0.7rem;
		}

		.banner-name-form {
			align-items: flex-start;
		}

		.banner-name-form input {
			width: 100%;
		}

		:global(.dashboard-stat) {
			min-height: 8.5rem;
		}

		.stat-content {
			min-height: 5rem;
		}

		:global(.dashboard-feature) {
			min-height: 11rem;
		}

		:global(.seasonal-feature) {
			min-height: 7rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.banner-edit,
		:global(.dashboard-stat),
		:global(.dashboard-feature),
		:global(.feature-card-arrow) {
			transition: none;
		}
	}
</style>
