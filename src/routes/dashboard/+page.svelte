<script lang="ts">
	import { enhance } from '$app/forms';
	import AnimatedCard from '$lib/components/ui/AnimatedCard.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import {
		Calendar,
		Heart,
		LogOut,
		Plus,
		Lightbulb,
		CalendarCheck,
		CheckCircle2,
		XCircle
	} from 'lucide-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> =
		{
			idea: { label: 'Ötlet', color: 'bg-purple-100 text-purple-700', icon: Lightbulb },
			planned: { label: 'Tervezve', color: 'bg-blue-100 text-blue-700', icon: CalendarCheck },
			completed: {
				label: 'Megvalósítva',
				color: 'bg-green-100 text-green-700',
				icon: CheckCircle2
			},
			cancelled: { label: 'Lemondva', color: 'bg-red-100 text-red-700', icon: XCircle }
		};

	function getStatus(date: { status: string }) {
		return statusConfig[date.status] ?? statusConfig.idea;
	}
</script>

<svelte:head>
	<title>Kezelőpult — Togetherly</title>
</svelte:head>

<div class="page">
	<FloatingHeart />

	<div class="container">
		<header class="header">
			<div class="logo">
				<Heart class="h-6 w-6 text-blush-500" />
				<span class="font-serif text-xl font-bold text-ink-900">Togetherly</span>
			</div>
			<form method="POST" action="/auth/logout" use:enhance>
				<AnimatedButton type="submit" variant="ghost" size="sm">
					<LogOut class="h-4 w-4" />
					Kijelentkezés
				</AnimatedButton>
			</form>
		</header>

		<div class="welcome">
			<h1 class="title">Szép napot, {data.participantName || ' kedves'}!</h1>
			<p class="subtitle">
				Ez a közös teretek: <strong>{data.couple.name}</strong>
			</p>
			<p class="subtitle">
				Tagok: {data.participants.map((p) => p.name).join(' & ')}
			</p>
		</div>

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

			{#if data.dates.length === 0}
				<AnimatedCard>
					<div class="empty">
						<p class="empty-text">Még nincsenek tervezett randik.</p>
						<AnimatedButton href="/plan" variant="primary" size="sm">Első randi tervezése ♥</AnimatedButton>
					</div>
				</AnimatedCard>
			{:else}
				{#each data.dates as date (date.id)}
					<a href="/dashboard/dates/{date.id}" class="date-link">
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
									{#if date.preferredTimeSlot}
										• {date.preferredTimeSlot}
									{/if}
								</p>
							</div>
						</AnimatedCard>
					</a>
				{/each}
			{/if}
		</div>
	</div>
</div>

<style>
	.page {
		min-height: 100vh;
		background: linear-gradient(135deg, #fff 0%, #fff5f7 50%, #fce4ec 100%);
		padding: 2rem 1rem;
	}

	.container {
		max-width: 600px;
		margin: 0 auto;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 2rem;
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
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 1.75rem;
		font-weight: 700;
		color: #333;
		margin: 0 0 0.5rem;
	}

	.subtitle {
		font-size: 0.95rem;
		color: #666;
		margin: 0.25rem 0;
	}

	.section {
		margin-bottom: 2rem;
	}

	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1rem;
	}

	.section-title {
		font-family: 'Playfair Display', Georgia, serif;
		font-size: 1.25rem;
		font-weight: 600;
		color: #333;
		margin: 0;
		display: flex;
		align-items: center;
	}

	.empty {
		text-align: center;
		padding: 2rem 1rem;
	}

	.empty-text {
		color: #999;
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
		color: #333;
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
		color: #666;
		margin: 0;
	}
</style>
