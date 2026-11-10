<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { ArrowLeft, RotateCcw, House, TreePine } from 'lucide-svelte';
	import { planner } from '$lib/stores/planner.svelte';
	import { toastStore } from '$lib/stores/toast.svelte';
	import { swipe } from '$lib/utils/swipe';
	import { slideFade } from '$lib/motion/transitions';
	import { formatBudget, CURRENCY_OPTIONS } from '$lib/utils/currency';
	import { formatHungarianDateLong } from '$lib/utils/date';
	import {
		NOTES_MAX_LENGTH,
		type DateType,
		type Mood,
		type FoodPreference,
		type WeatherPreference,
		type TravelDistance,
		type DressCode,
		type IndoorOutdoor
	} from '$lib/types/datePlan';
	import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
	import OptionGrid from '$lib/components/ui/OptionGrid.svelte';
	import Slider from '$lib/components/ui/Slider.svelte';
	import SegmentedToggle from '$lib/components/ui/SegmentedToggle.svelte';
	import QuestionCard from '$lib/components/planner/QuestionCard.svelte';
	import NavigationButtons from '$lib/components/planner/NavigationButtons.svelte';
	import CalendarPicker from '$lib/components/planner/CalendarPicker.svelte';
	import TimePicker from '$lib/components/planner/TimePicker.svelte';
	import ReviewCard from '$lib/components/planner/ReviewCard.svelte';
	import SummaryCard from '$lib/components/planner/SummaryCard.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import AnimatedButton from '$lib/components/ui/AnimatedButton.svelte';
	import {
		DATE_TYPE_OPTIONS,
		MOOD_OPTIONS,
		FOOD_OPTIONS,
		WEATHER_OPTIONS,
		TRAVEL_DISTANCE_OPTIONS,
		DRESS_CODE_OPTIONS,
		TIME_SLOT_OPTIONS,
		QUESTION_COPY,
		findOptionLabel,
		describeSurpriseLevel
	} from '$lib/data/questions';

	import type { PageData } from './$types';

	let _data: PageData = $props();

	const INDOOR_OUTDOOR_OPTIONS = [
		{ value: 'indoor', label: 'Fedél alatt', icon: House },
		{ value: 'outdoor', label: 'Szabad ég alatt', icon: TreePine }
	];

	const PHASES = [
		{ label: 'Típus', steps: ['dateType', 'mood'] },
		{ label: 'Részletek', steps: ['budget', 'preferredDate', 'preferredTime'] },
		{ label: 'Helyszín', steps: ['indoorOutdoor', 'food', 'weather', 'travelDistance'] },
		{ label: 'Stílus', steps: ['dressCode', 'surpriseLevel', 'notes'] },
		{ label: 'Összegzés', steps: ['review'] }
	];

	const currentPhase = $derived(PHASES.findIndex((p) => p.steps.includes(planner.currentStepId)));

	const STORAGE_KEY = 'togetherly:wizard-answers';

	let formEl: HTMLFormElement | undefined = $state();
	let submitting = $state(false);
	let mounted = $state(false);
	let showConfirmDialog = $state(false);
	let showResumeDialog = $state(false);

	function hasPersistedAnswers(): boolean {
		if (typeof window === 'undefined') return false;
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return false;
		try {
			const saved = JSON.parse(raw) as Record<string, unknown>;
			return Object.keys(saved).some(
				(k) => saved[k] !== undefined && saved[k] !== null && saved[k] !== ''
			);
		} catch {
			return false;
		}
	}

	function handleResume() {
		planner.direction = 1;
		showResumeDialog = false;
	}

	function handleStartFresh() {
		planner.reset();
		showResumeDialog = false;
	}

	function handleConfirmSubmit() {
		showConfirmDialog = false;
		formEl?.requestSubmit();
	}

	function handleNext() {
		if (!planner.isStepValid()) {
			toastStore.error('Válassz egy választ, mielőtt továbblépnél.');
			return;
		}
		planner.next();
	}

	function handlePrev() {
		if (planner.isFirstStep) {
			goto('/dashboard');
			return;
		}
		planner.prev();
	}

	onMount(() => {
		mounted = true;

		const urlDate = new URLSearchParams(window.location.search).get('date');
		if (urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate)) {
			planner.reset();
			planner.setField('preferredDate', urlDate);
			history.replaceState(null, '', '/plan');
			return;
		}

		if (hasPersistedAnswers()) {
			showResumeDialog = true;
		}
	});
</script>

<svelte:head>
	<title>Randi tervezése — Togetherly</title>
</svelte:head>

{#if mounted}
	<div
		class="relative flex min-h-[100svh] flex-col"
		in:fly={{ y: 20, duration: 400 }}
		use:swipe={{
			onSwipeLeft: () => !planner.isReviewStep && handleNext(),
			onSwipeRight: handlePrev
		}}
	>
		<header
			class="flex items-center gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-3 sm:px-8"
		>
			<a
				href="/dashboard"
				aria-label="Vissza a kezelőpultra"
				class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-2 hover:text-text-primary"
			>
				<ArrowLeft class="h-5 w-5" aria-hidden="true" />
			</a>
			<div class="flex-1">
				<ProgressBar
					value={planner.stepIndex + 1}
					max={planner.totalSteps}
					variant="phases"
					phases={PHASES}
					currentPhase={currentPhase >= 0 ? currentPhase : 0}
				/>
			</div>
			<span class="hidden text-xs font-medium text-text-muted sm:inline">Automatikusan mentve</span>
		</header>

		<main class="flex flex-1 items-center justify-center px-4 pt-4 pb-28 sm:px-8">
			<form
				bind:this={formEl}
				method="POST"
				action="?/submit"
				class="w-full max-w-2xl"
				use:enhance={() => {
					submitting = true;
					return async ({ result, update }) => {
						submitting = false;
						if (result.type === 'redirect') {
							localStorage.removeItem('togetherly:wizard-answers');
							localStorage.removeItem('togetherly:wizard-step');
							await goto(result.location);
							return;
						}
						if (result.type === 'failure') {
							const data = result.data as { errors?: { message: string }[] } | undefined;
							toastStore.error(data?.errors?.[0]?.message ?? 'Valami hiba történt, próbáld újra.');
						}
						await update();
					};
				}}
			>
				<input type="hidden" name="dateType" value={planner.answers.dateType ?? ''} />
				<input type="hidden" name="dateTypeCustom" value={planner.answers.dateTypeCustom ?? ''} />
				<input type="hidden" name="mood" value={planner.answers.mood ?? ''} />
				<input type="hidden" name="budget" value={planner.answers.budget ?? ''} />
				<input
					type="hidden"
					name="budgetCurrency"
					value={planner.answers.budgetCurrency ?? 'EUR'}
				/>
				<input type="hidden" name="preferredDate" value={planner.answers.preferredDate ?? ''} />
				<input
					type="hidden"
					name="preferredTimeSlot"
					value={planner.answers.preferredTimeSlot ?? ''}
				/>
				<input
					type="hidden"
					name="preferredTimeExact"
					value={planner.answers.preferredTimeExact ?? ''}
				/>
				<input type="hidden" name="indoorOutdoor" value={planner.answers.indoorOutdoor ?? ''} />
				<input type="hidden" name="food" value={planner.answers.food ?? ''} />
				<input type="hidden" name="foodCustom" value={planner.answers.foodCustom ?? ''} />
				<input type="hidden" name="weather" value={planner.answers.weather ?? ''} />
				<input type="hidden" name="travelDistance" value={planner.answers.travelDistance ?? ''} />
				<input type="hidden" name="dressCode" value={planner.answers.dressCode ?? ''} />
				<input type="hidden" name="surpriseLevel" value={planner.answers.surpriseLevel ?? ''} />
				<input type="hidden" name="notes" value={planner.answers.notes ?? ''} />
				<input type="hidden" name="title" value={planner.answers.title ?? ''} />

				<div class="grid min-h-[480px]">
					{#key planner.stepIndex}
						<div class="col-start-1 row-start-1" transition:slideFade={{ direction: planner.direction }}>
							{#if planner.currentStepId === 'dateType'}
								<QuestionCard
									title={QUESTION_COPY.dateType.title}
									subtitle={QUESTION_COPY.dateType.subtitle}
									icon={QUESTION_COPY.dateType.icon}
								>
									<OptionGrid
										options={DATE_TYPE_OPTIONS}
										value={planner.answers.dateType ?? ''}
										onselect={(v) => planner.setField('dateType', v as DateType)}
									/>
									{#if planner.answers.dateType === 'custom'}
										<input
											type="text"
											placeholder="Meséld el, mire gondolsz..."
											value={planner.answers.dateTypeCustom ?? ''}
											oninput={(event) =>
												planner.setField(
													'dateTypeCustom',
													(event.currentTarget as HTMLInputElement).value
												)}
											class="mt-4 w-full rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
										/>
									{/if}
								</QuestionCard>
							{:else if planner.currentStepId === 'mood'}
								<QuestionCard
									title={QUESTION_COPY.mood.title}
									subtitle={QUESTION_COPY.mood.subtitle}
									icon={QUESTION_COPY.mood.icon}
								>
									<OptionGrid
										options={MOOD_OPTIONS}
										value={planner.answers.mood ?? ''}
										onselect={(v) => planner.setField('mood', v as Mood)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'budget'}
								<QuestionCard
									title={QUESTION_COPY.budget.title}
									subtitle={QUESTION_COPY.budget.subtitle}
									icon={QUESTION_COPY.budget.icon}
								>
									<div class="flex gap-3">
										<input
											type="number"
											min="0"
											max="99999999"
											placeholder="0"
											value={planner.answers.budget ?? ''}
											oninput={(e) => {
												const v = parseInt((e.target as HTMLInputElement).value, 10);
												planner.setField('budget', isNaN(v) ? 0 : v);
											}}
											class="flex-1 rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
										/>
										<select
											value={planner.answers.budgetCurrency ?? 'EUR'}
											onchange={(e) =>
												planner.setField('budgetCurrency', (e.target as HTMLSelectElement).value)}
											class="w-36 rounded-2xl border border-border-subtle bg-surface-1 px-3 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
										>
											{#each CURRENCY_OPTIONS as opt (opt.value)}
												<option value={opt.value}>{opt.label}</option>
											{/each}
										</select>
									</div>
									<p class="mt-2 text-center text-sm text-text-muted">
										{formatBudget(
											planner.answers.budget ?? 0,
											planner.answers.budgetCurrency ?? 'EUR'
										)}
									</p>
								</QuestionCard>
							{:else if planner.currentStepId === 'preferredDate'}
								<QuestionCard
									title={QUESTION_COPY.preferredDate.title}
									subtitle={QUESTION_COPY.preferredDate.subtitle}
									icon={QUESTION_COPY.preferredDate.icon}
								>
									<CalendarPicker
										value={planner.answers.preferredDate ?? null}
										onSelect={(iso) => planner.setField('preferredDate', iso)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'preferredTime'}
								<QuestionCard
									title={QUESTION_COPY.preferredTime.title}
									subtitle={QUESTION_COPY.preferredTime.subtitle}
									icon={QUESTION_COPY.preferredTime.icon}
								>
									<TimePicker
										timeSlot={planner.answers.preferredTimeSlot}
										exact={planner.answers.preferredTimeExact ?? null}
										onSlotChange={(slot) => planner.setField('preferredTimeSlot', slot)}
										onExactChange={(exact) => planner.setField('preferredTimeExact', exact)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'indoorOutdoor'}
								<QuestionCard
									title={QUESTION_COPY.indoorOutdoor.title}
									subtitle={QUESTION_COPY.indoorOutdoor.subtitle}
									icon={QUESTION_COPY.indoorOutdoor.icon}
								>
									<SegmentedToggle
										options={INDOOR_OUTDOOR_OPTIONS}
										value={planner.answers.indoorOutdoor ?? ''}
										onselect={(v) => planner.setField('indoorOutdoor', v as IndoorOutdoor)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'food'}
								<QuestionCard
									title={QUESTION_COPY.food.title}
									subtitle={QUESTION_COPY.food.subtitle}
									icon={QUESTION_COPY.food.icon}
								>
									<OptionGrid
										options={FOOD_OPTIONS}
										value={planner.answers.food ?? ''}
										onselect={(v) => planner.setField('food', v as FoodPreference)}
									/>
									{#if planner.answers.food === 'custom'}
										<input
											type="text"
											placeholder="Mire vágysz igazán?"
											value={planner.answers.foodCustom ?? ''}
											oninput={(event) =>
												planner.setField(
													'foodCustom',
													(event.currentTarget as HTMLInputElement).value
												)}
											class="mt-4 w-full rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
										/>
									{/if}
								</QuestionCard>
							{:else if planner.currentStepId === 'weather'}
								<QuestionCard
									title={QUESTION_COPY.weather.title}
									subtitle={QUESTION_COPY.weather.subtitle}
									icon={QUESTION_COPY.weather.icon}
								>
									<OptionGrid
										options={WEATHER_OPTIONS}
										value={planner.answers.weather ?? ''}
										onselect={(v) => planner.setField('weather', v as WeatherPreference)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'travelDistance'}
								<QuestionCard
									title={QUESTION_COPY.travelDistance.title}
									subtitle={QUESTION_COPY.travelDistance.subtitle}
									icon={QUESTION_COPY.travelDistance.icon}
								>
									<OptionGrid
										options={TRAVEL_DISTANCE_OPTIONS}
										value={planner.answers.travelDistance ?? ''}
										onselect={(v) => planner.setField('travelDistance', v as TravelDistance)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'dressCode'}
								<QuestionCard
									title={QUESTION_COPY.dressCode.title}
									subtitle={QUESTION_COPY.dressCode.subtitle}
									icon={QUESTION_COPY.dressCode.icon}
								>
									<OptionGrid
										options={DRESS_CODE_OPTIONS}
										value={planner.answers.dressCode ?? ''}
										onselect={(v) => planner.setField('dressCode', v as DressCode)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'surpriseLevel'}
								<QuestionCard
									title={QUESTION_COPY.surpriseLevel.title}
									subtitle={QUESTION_COPY.surpriseLevel.subtitle}
									icon={QUESTION_COPY.surpriseLevel.icon}
								>
									<Slider
										bind:value={
											() => planner.answers.surpriseLevel ?? 50,
											(v) => planner.setField('surpriseLevel', v)
										}
										min={0}
										max={100}
										step={5}
										label="Meglepetés-szint"
										formatValue={(v) => describeSurpriseLevel(v)}
									/>
								</QuestionCard>
							{:else if planner.currentStepId === 'notes'}
								<QuestionCard
									title={QUESTION_COPY.notes.title}
									subtitle={QUESTION_COPY.notes.subtitle}
									icon={QUESTION_COPY.notes.icon}
								>
									<textarea
										rows={5}
										maxlength={NOTES_MAX_LENGTH}
										placeholder="Írj ide bármit, ami eszedbe jut..."
										value={planner.answers.notes ?? ''}
										oninput={(event) =>
											planner.setField('notes', (event.currentTarget as HTMLTextAreaElement).value)}
										class="w-full resize-none rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3 text-base text-text-primary shadow-soft focus:border-status-planned focus:outline-none"
									></textarea>
									<p class="mt-1.5 text-right text-xs text-text-muted">
										{(planner.answers.notes ?? '').length} / {NOTES_MAX_LENGTH}
									</p>
								</QuestionCard>
							{:else if planner.currentStepId === 'review'}
								<div class="space-y-4">
									<h2 class="mb-2 font-serif text-3xl text-text-primary sm:text-4xl">
										Nézzük át, mit terveztünk
									</h2>
									<p class="mb-6 text-text-secondary">
										Ha valami nem stimmel, bátran módosíthatod még bármit.
									</p>

									<div class="field">
										<label for="title" class="label text-sm font-medium text-ink-700">
											Randi neve (opcionális)
										</label>
										<input
											type="text"
											id="title"
											name="title"
											value={planner.answers.title ?? ''}
											oninput={(e) =>
												planner.setField(
													'title',
													(e.target as HTMLInputElement).value || undefined
												)}
											placeholder={findOptionLabel(DATE_TYPE_OPTIONS, planner.answers.dateType)}
											maxlength={100}
											class="w-full rounded-2xl border-2 border-border-subtle bg-surface-1 px-4 py-3 text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-status-planned"
										/>
										<p class="mt-1 text-xs text-text-muted">
											Ha üresen hagyod, a randi típusa alapján generáljuk.
										</p>
									</div>

									<SummaryCard
										dateTypeLabel={findOptionLabel(DATE_TYPE_OPTIONS, planner.answers.dateType)}
										moodLabel={findOptionLabel(MOOD_OPTIONS, planner.answers.mood)}
										dateLabel={planner.answers.preferredDate
											? formatHungarianDateLong(planner.answers.preferredDate)
											: '—'}
										timeLabel={planner.answers.preferredTimeExact ??
											findOptionLabel(TIME_SLOT_OPTIONS, planner.answers.preferredTimeSlot)}
										budgetLabel={formatBudget(
											planner.answers.budget ?? 0,
											planner.answers.budgetCurrency ?? 'EUR'
										)}
									/>

									<div class="grid gap-4 sm:grid-cols-2">
										<ReviewCard
											title="Randi és hangulat"
											icon={QUESTION_COPY.dateType.icon}
											onEdit={() => planner.goToStep('dateType')}
											items={[
												{
													label: 'Típus',
													value:
														planner.answers.dateType === 'custom'
															? (planner.answers.dateTypeCustom ?? '—')
															: findOptionLabel(DATE_TYPE_OPTIONS, planner.answers.dateType)
												},
												{
													label: 'Hangulat',
													value: findOptionLabel(MOOD_OPTIONS, planner.answers.mood)
												}
											]}
										/>

										<ReviewCard
											title="Helyszín"
											icon={QUESTION_COPY.indoorOutdoor.icon}
											onEdit={() => planner.goToStep('indoorOutdoor')}
											items={[
												{
													label: 'Fedél alatt / kint',
													value: findOptionLabel(
														INDOOR_OUTDOOR_OPTIONS,
														planner.answers.indoorOutdoor
													)
												},
												{
													label: 'Időjárás',
													value: findOptionLabel(WEATHER_OPTIONS, planner.answers.weather)
												},
												{
													label: 'Utazási idő',
													value: findOptionLabel(
														TRAVEL_DISTANCE_OPTIONS,
														planner.answers.travelDistance
													)
												}
											]}
										/>

										<ReviewCard
											title="Étel és büdzsé"
											icon={QUESTION_COPY.food.icon}
											onEdit={() => planner.goToStep('food')}
											items={[
												{
													label: 'Konyha',
													value:
														planner.answers.food === 'custom'
															? (planner.answers.foodCustom ?? '—')
															: findOptionLabel(FOOD_OPTIONS, planner.answers.food)
												},
												{
													label: 'Keret',
													value: formatBudget(
														planner.answers.budget ?? 0,
														planner.answers.budgetCurrency ?? 'EUR'
													)
												}
											]}
										/>

										<ReviewCard
											title="Öltözék és meglepetés"
											icon={QUESTION_COPY.surpriseLevel.icon}
											onEdit={() => planner.goToStep('dressCode')}
											items={[
												{
													label: 'Dresszkód',
													value: findOptionLabel(DRESS_CODE_OPTIONS, planner.answers.dressCode)
												},
												{
													label: 'Meglepetés',
													value: describeSurpriseLevel(planner.answers.surpriseLevel ?? 50)
												}
											]}
										/>
									</div>

									{#if planner.answers.notes}
										<ReviewCard
											title="Megjegyzés"
											icon={QUESTION_COPY.notes.icon}
											onEdit={() => planner.goToStep('notes')}
											items={[{ label: 'Üzenet', value: planner.answers.notes }]}
										/>
									{/if}
								</div>
							{/if}
						</div>
					{/key}
				</div>

				<div class="mt-6">
					<NavigationButtons
						onPrev={handlePrev}
						showPrev={true}
						nextLabel={planner.isReviewStep ? 'Randi megerősítése ♥' : 'Tovább'}
						nextType="button"
						nextLoading={submitting}
						onNext={planner.isReviewStep ? () => (showConfirmDialog = true) : handleNext}
					/>
				</div>
			</form>
		</main>
	</div>

	<Dialog
		open={showConfirmDialog}
		title="Megerősíted?"
		description="A randiterved elküldésre kerül, és mindketten kaptok róla emailt."
		onClose={() => (showConfirmDialog = false)}
	>
		<div class="flex flex-col gap-3 sm:flex-row-reverse">
			<AnimatedButton onclick={handleConfirmSubmit} loading={submitting} fullWidth>
				Igen, küldjük! ♥
			</AnimatedButton>
			<AnimatedButton variant="secondary" onclick={() => (showConfirmDialog = false)} fullWidth>
				Mégsem
			</AnimatedButton>
		</div>
	</Dialog>

	<Dialog
		open={showResumeDialog}
		title="Folytatod, ahol abbahagytad?"
		description="Már voltak kitöltött válaszaid legutóbb. Folytatjuk?"
		onClose={handleResume}
	>
		<div class="flex flex-col gap-3 sm:flex-row-reverse">
			<AnimatedButton onclick={handleResume} fullWidth>Folytatás</AnimatedButton>
			<AnimatedButton
				variant="secondary"
				onclick={handleStartFresh}
				fullWidth
				icon={RotateCcw}
				iconPosition="left"
			>
				Újrakezdés
			</AnimatedButton>
		</div>
	</Dialog>
{/if}
