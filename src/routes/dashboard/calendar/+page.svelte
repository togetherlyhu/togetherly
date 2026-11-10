<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ChevronLeft,
		ChevronRight,
		Calendar as CalendarIcon,
		Plus,
		ArrowRight
	} from 'lucide-svelte';
	import { slide } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import IconButton from '$lib/components/ui/IconButton.svelte';
	import PageHeader from '$lib/components/ui/PageHeader.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import FloatingHeart from '$lib/components/animations/FloatingHeart.svelte';
	import { consumeToast } from '$lib/utils/toast';
	import { todayIsoDate } from '$lib/utils/date';
	import { swipe } from '$lib/utils/swipe';
	import { cn } from '$lib/utils/cn';
	import { getDateStatus } from '$lib/config/dateStatus';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const MONTH_NAMES = [
		'január',
		'február',
		'március',
		'április',
		'május',
		'június',
		'július',
		'augusztus',
		'szeptember',
		'október',
		'november',
		'december'
	];
	const WEEKDAY_LABELS = ['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'];

	const today = todayIsoDate();
	const initial = parseIso(today);
	let viewYear = $state(initial.year);
	let viewMonth = $state(initial.month);
	let selectedDay = $state<number | null>(null);

	onMount(() => {
		consumeToast();
	});

	function parseIso(iso: string) {
		const [year, month, day] = iso.split('-').map(Number);
		return { year, month: month - 1, day };
	}

	function toIso(year: number, month: number, day: number): string {
		return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
	}

	function daysInMonth(year: number, month: number): number {
		return new Date(year, month + 1, 0).getDate();
	}

	function mondayFirstWeekday(year: number, month: number, day: number): number {
		const jsDay = new Date(year, month, day).getDay();
		return (jsDay + 6) % 7;
	}

	const calendarDays = $derived.by(() => {
		const total = daysInMonth(viewYear, viewMonth);
		const leading = mondayFirstWeekday(viewYear, viewMonth, 1);
		const days: (number | null)[] = Array.from({ length: leading }, () => null);
		for (let day = 1; day <= total; day++) days.push(day);
		return days;
	});

	function datesForDay(day: number): typeof data.dates {
		const iso = toIso(viewYear, viewMonth, day);
		return data.dates.filter((d) => d.preferredDate === iso);
	}

	function goToPrevMonth() {
		if (viewMonth === 0) {
			viewMonth = 11;
			viewYear -= 1;
		} else {
			viewMonth -= 1;
		}
		selectedDay = null;
	}

	function goToNextMonth() {
		if (viewMonth === 11) {
			viewMonth = 0;
			viewYear += 1;
		} else {
			viewMonth += 1;
		}
		selectedDay = null;
	}

	function goToToday() {
		const t = parseIso(today);
		viewYear = t.year;
		viewMonth = t.month;
		selectedDay = t.day;
	}

	function selectDay(day: number) {
		selectedDay = selectedDay === day ? null : day;
	}

	const selectedDayDates = $derived(selectedDay !== null ? datesForDay(selectedDay) : []);

	const selectedDayIso = $derived(
		selectedDay !== null ? toIso(viewYear, viewMonth, selectedDay) : ''
	);

	const selectedDayLabel = $derived(
		selectedDay !== null
			? new Date(viewYear, viewMonth, selectedDay).toLocaleDateString('hu-HU', {
					weekday: 'long',
					month: 'long',
					day: 'numeric'
				})
			: ''
	);

	const isCurrentMonth = $derived(viewYear === initial.year && viewMonth === initial.month);

	const monthPrefix = $derived(`${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`);

	const datesInMonth = $derived(
		data.dates
			.filter((d) => d.preferredDate?.startsWith(monthPrefix))
			.sort((a, b) => (a.preferredDate ?? '').localeCompare(b.preferredDate ?? ''))
	);

	function formatDayDate(iso: string): string {
		return new Date(`${iso}T00:00:00`).toLocaleDateString('hu-HU', {
			month: 'long',
			day: 'numeric',
			weekday: 'short'
		});
	}

	function handleBackdropKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') selectedDay = null;
	}
</script>

<svelte:head>
	<title>Naptár — Togetherly</title>
</svelte:head>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="page"
	onclick={(e) => {
		const target = e.target as HTMLElement;
		if (!target.closest('.calendar-card') && !target.closest('.day-popover')) {
			selectedDay = null;
		}
	}}
	onkeydown={handleBackdropKeydown}
>
	<FloatingHeart />

	<div class="container">
		<Breadcrumb
			items={[
				{ label: 'Kezelőpult', href: '/dashboard' },
				{ label: 'Naptár' }
			]}
		/>
		<PageHeader title="Naptár" subtitle="A közös randik áttekintése" />

		<div
			class="calendar-wrapper"
			use:swipe={{
				onSwipeLeft: goToNextMonth,
				onSwipeRight: goToPrevMonth,
				threshold: 40
			}}
		>
			<div class="calendar-card">
				<div class="month-nav">
					<IconButton icon={ChevronLeft} label="Előző hónap" size="sm" onclick={goToPrevMonth} />
					<div class="month-title-row">
						<p class="font-serif text-lg text-ink-900">{MONTH_NAMES[viewMonth]} {viewYear}</p>
						{#if !isCurrentMonth}
							<button type="button" class="today-btn" onclick={goToToday}>Ma</button>
						{/if}
					</div>
					<IconButton
						icon={ChevronRight}
						label="Következő hónap"
						size="sm"
						onclick={goToNextMonth}
					/>
				</div>

				<div class="weekday-header">
					{#each WEEKDAY_LABELS as label (label)}
						<span>{label}</span>
					{/each}
				</div>

				<div class="day-grid">
					{#each calendarDays as day, index (index)}
						{#if day === null}
							<span></span>
						{:else}
							{@const dayDates = datesForDay(day)}
							{@const hasDates = dayDates.length > 0}
							{@const isSelected = selectedDay === day}
							{@const isToday = today === toIso(viewYear, viewMonth, day)}
							<button
								type="button"
								class={cn(
									'day-cell',
									isToday && 'today',
									isSelected && 'selected',
									hasDates && 'has-dates'
								)}
								onclick={() => selectDay(day)}
							>
								<span class="day-number">{day}</span>
								{#if hasDates}
									<div class="dot-row">
										{#each dayDates.slice(0, 3) as d (d.id)}
											<span class="dot {getDateStatus(d.status).dotColor}"></span>
										{/each}
										{#if dayDates.length > 3}
											<span class="dot-overflow">+{dayDates.length - 3}</span>
										{/if}
									</div>
								{/if}
							</button>
						{/if}
					{/each}
				</div>
			</div>
		</div>

		<!-- Day popover -->
		{#if selectedDay !== null}
			<div class="day-popover" transition:slide={{ duration: 200, easing: quintOut }}>
				<p class="day-popover-label">{selectedDayLabel}</p>

				{#if selectedDayDates.length > 0}
					<div class="day-popover-dates">
						{#each selectedDayDates as date (date.id)}
							<a href="/dashboard/dates/{date.id}" class="day-popover-date-link">
								<div class="day-popover-date-card">
									<div class="day-popover-date-header">
										<h3 class="day-popover-date-title">{date.title || 'Randi'}</h3>
										<span class="status-badge {getDateStatus(date.status).badgeColor}">
											{getDateStatus(date.status).label}
										</span>
									</div>
									{#if date.timeLabel}
										<p class="day-popover-date-time">{date.timeLabel}</p>
									{/if}
								</div>
							</a>
						{/each}
					</div>
				{/if}

				{#if selectedDayIso >= today}
					<a href="/plan?date={selectedDayIso}" class="day-popover-create">
						<Plus class="h-4 w-4" />
						Új randi erre a napra
						<span style="margin-left: auto"><ArrowRight class="h-4 w-4" /></span>
					</a>
				{/if}
			</div>
		{/if}

		<!-- Month dates list -->
		<div class="month-dates">
			{#if datesInMonth.length === 0}
				<p class="month-dates-empty">Még nincsenek randik ebben a hónapban.</p>
			{:else}
				{#each datesInMonth as date (date.id)}
					<a href="/dashboard/dates/{date.id}" class="month-date-link">
						<div class="month-date-card">
							<div class="month-date-left">
								<span class="month-date-day">{formatDayDate(date.preferredDate)}</span>
								{#if date.timeLabel}
									<span class="month-date-time">{date.timeLabel}</span>
								{/if}
							</div>
							<div class="month-date-right">
								<span class="status-badge {getDateStatus(date.status).badgeColor}">
									{getDateStatus(date.status).label}
								</span>
								<h3 class="month-date-title">{date.title || 'Randi'}</h3>
							</div>
						</div>
					</a>
				{/each}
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
		max-width: 500px;
		margin: 0 auto;
	}

	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1.5rem;
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.calendar-wrapper {
		touch-action: pan-y;
	}

	.calendar-card {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 1.25rem;
		padding: 1.25rem;
		box-shadow:
			0 1px 2px rgba(43, 34, 48, 0.04),
			0 12px 28px -8px rgba(43, 34, 48, 0.12);
	}

	.month-nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1rem;
	}

	.month-title-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.today-btn {
		background: none;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		padding: 0.15rem 0.5rem;
		font-size: 0.7rem;
		font-weight: 500;
		color: var(--accent);
		cursor: pointer;
		transition: all 0.2s;
	}

	.today-btn:hover {
		background: var(--bg-secondary);
		border-color: var(--accent);
	}

	.weekday-header {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		text-align: center;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--text-muted);
		margin-bottom: 0.25rem;
	}

	.weekday-header span {
		padding: 0.25rem 0;
	}

	.day-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 2px;
	}

	.day-cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		aspect-ratio: 1;
		border: none;
		background: none;
		border-radius: 0.75rem;
		cursor: pointer;
		transition: all 0.15s;
		position: relative;
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--text-primary);
	}

	.day-cell:hover {
		background: var(--bg-secondary);
	}

	.day-cell.today {
		border: 1.5px solid var(--border);
	}

	.day-cell.selected {
		background: linear-gradient(135deg, #e8749e, #d1487c);
		color: white;
		box-shadow:
			0 0 0 1px rgba(183, 110, 121, 0.15),
			0 4px 12px rgba(232, 116, 158, 0.25);
	}

	.day-cell.selected .day-number {
		color: white;
	}

	.day-cell.has-dates {
		font-weight: 600;
	}

	.day-number {
		line-height: 1;
	}

	.dot-row {
		display: flex;
		gap: 3px;
		align-items: center;
		position: absolute;
		bottom: 4px;
	}

	.dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
	}

	.dot-overflow {
		font-size: 0.5rem;
		font-weight: 600;
		color: var(--text-muted);
		line-height: 1;
	}

	.day-popover {
		margin-top: 1rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 1rem;
		padding: 1rem;
		box-shadow:
			0 1px 2px rgba(43, 34, 48, 0.04),
			0 8px 20px -6px rgba(43, 34, 48, 0.1);
	}

	.day-popover-label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-secondary);
		text-transform: capitalize;
		margin: 0 0 0.75rem;
	}

	.day-popover-dates {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		margin-bottom: 0.75rem;
	}

	.day-popover-date-link {
		display: block;
		text-decoration: none;
		color: inherit;
	}

	.day-popover-date-card {
		padding: 0.5rem 0.75rem;
		border-radius: 0.75rem;
		background: var(--bg-secondary);
		border: 1px solid var(--border);
		transition: background 0.15s;
	}

	.day-popover-date-card:hover {
		background: var(--border);
	}

	.day-popover-date-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
	}

	.day-popover-date-title {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0;
	}

	.status-badge {
		display: inline-flex;
		align-items: center;
		padding: 0.15rem 0.5rem;
		border-radius: 1rem;
		font-size: 0.6rem;
		font-weight: 500;
		white-space: nowrap;
	}

	.day-popover-date-time {
		font-size: 0.75rem;
		color: var(--text-secondary);
		margin: 0.15rem 0 0;
	}

	.day-popover-create {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 0.75rem;
		border-radius: 0.75rem;
		background: linear-gradient(135deg, #e8749e, #d1487c);
		color: white;
		text-decoration: none;
		font-size: 0.85rem;
		font-weight: 600;
		transition:
			transform 0.15s,
			box-shadow 0.15s;
	}

	.day-popover-create:hover {
		transform: translateY(-1px);
		box-shadow: 0 4px 12px rgba(232, 116, 158, 0.3);
	}

	.day-popover-create:active {
		transform: scale(0.98);
	}

	.month-dates {
		margin-top: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.month-dates-empty {
		text-align: center;
		color: var(--text-muted);
		font-size: 0.9rem;
		padding: 1.5rem 1rem;
		margin: 0;
	}

	.month-date-link {
		display: block;
		text-decoration: none;
		color: inherit;
	}

	.month-date-card {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 1rem;
		padding: 0.75rem 1rem;
		box-shadow:
			0 1px 2px rgba(43, 34, 48, 0.04),
			0 4px 12px -4px rgba(43, 34, 48, 0.08);
		transition:
			transform 0.15s,
			box-shadow 0.15s;
	}

	.month-date-link:hover .month-date-card {
		transform: translateY(-1px);
		box-shadow:
			0 1px 2px rgba(43, 34, 48, 0.04),
			0 8px 20px -6px rgba(43, 34, 48, 0.12);
	}

	.month-date-left {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		min-width: 0;
	}

	.month-date-day {
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--text-secondary);
		text-transform: capitalize;
	}

	.month-date-time {
		font-size: 0.7rem;
		color: var(--text-muted);
	}

	.month-date-right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.2rem;
		min-width: 0;
		text-align: right;
	}

	.month-date-title {
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--text-primary);
		margin: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 200px;
	}

	.empty {
		text-align: center;
		padding: 2rem 1rem;
	}

	.empty-text {
		color: var(--text-muted);
		margin-bottom: 1rem;
	}
</style>
