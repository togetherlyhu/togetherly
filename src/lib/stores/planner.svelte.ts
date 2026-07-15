/**
 * Runes-based state machine driving the fullscreen questionnaire wizard.
 * In-progress answers persist to localStorage so an accidental refresh or
 * closed tab doesn't lose the visitor's progress.
 */
import { QUESTION_STEP_ORDER } from '$lib/data/questions';
import type { WizardAnswers, WizardStepId } from '$lib/types/wizard';

const STORAGE_KEY = 'togetherly:wizard-answers';
const STEP_KEY = 'togetherly:wizard-step';

export const WIZARD_STEP_ORDER: WizardStepId[] = [...QUESTION_STEP_ORDER, 'review'];

const DEFAULT_ANSWERS: WizardAnswers = {
	budget: 0,
	budgetCurrency: 'EUR',
	surpriseLevel: 50
};

function loadPersistedAnswers(): WizardAnswers {
	if (typeof window === 'undefined') return {};
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		return raw ? (JSON.parse(raw) as WizardAnswers) : {};
	} catch {
		return {};
	}
}

function loadPersistedStep(): number {
	if (typeof window === 'undefined') return 0;
	try {
		const raw = window.localStorage.getItem(STEP_KEY);
		const step = raw ? Number(raw) : 0;
		return Number.isFinite(step) && step >= 0 && step < WIZARD_STEP_ORDER.length ? step : 0;
	} catch {
		return 0;
	}
}

class PlannerStore {
	answers = $state<WizardAnswers>({ ...DEFAULT_ANSWERS, ...loadPersistedAnswers() });
	stepIndex = $state(loadPersistedStep());
	direction = $state<1 | -1>(1);

	readonly totalSteps = WIZARD_STEP_ORDER.length;

	currentStepId = $derived(WIZARD_STEP_ORDER[this.stepIndex]);
	isReviewStep = $derived(this.currentStepId === 'review');
	isFirstStep = $derived(this.stepIndex === 0);
	progressPercent = $derived(((this.stepIndex + 1) / this.totalSteps) * 100);

	private persist() {
		if (typeof window === 'undefined') return;
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.answers));
		window.localStorage.setItem(STEP_KEY, String(this.stepIndex));
	}

	setField<K extends keyof WizardAnswers>(field: K, value: WizardAnswers[K]) {
		this.answers = { ...this.answers, [field]: value };
		this.persist();
	}

	isStepValid(stepId: WizardStepId = this.currentStepId): boolean {
		switch (stepId) {
			case 'dateType':
				return (
					!!this.answers.dateType &&
					(this.answers.dateType !== 'custom' || !!this.answers.dateTypeCustom?.trim())
				);
			case 'mood':
				return !!this.answers.mood;
			case 'budget':
				return typeof this.answers.budget === 'number';
			case 'preferredDate':
				return !!this.answers.preferredDate;
			case 'preferredTime':
				return !!this.answers.preferredTimeSlot;
			case 'indoorOutdoor':
				return !!this.answers.indoorOutdoor;
			case 'food':
				return (
					!!this.answers.food &&
					(this.answers.food !== 'custom' || !!this.answers.foodCustom?.trim())
				);
			case 'weather':
				return !!this.answers.weather;
			case 'travelDistance':
				return !!this.answers.travelDistance;
			case 'dressCode':
				return !!this.answers.dressCode;
			case 'surpriseLevel':
				return typeof this.answers.surpriseLevel === 'number';
			case 'notes':
			case 'review':
				return true;
			default:
				return false;
		}
	}

	next() {
		if (!this.isStepValid() || this.stepIndex >= this.totalSteps - 1) return;
		this.direction = 1;
		this.stepIndex += 1;
		this.persist();
	}

	prev() {
		if (this.stepIndex <= 0) return;
		this.direction = -1;
		this.stepIndex -= 1;
		this.persist();
	}

	goToStep(stepId: WizardStepId) {
		const index = WIZARD_STEP_ORDER.indexOf(stepId);
		if (index === -1) return;
		this.direction = index > this.stepIndex ? 1 : -1;
		this.stepIndex = index;
		this.persist();
	}

	reset() {
		this.answers = { ...DEFAULT_ANSWERS };
		this.stepIndex = 0;
		this.direction = 1;
		if (typeof window !== 'undefined') {
			window.localStorage.removeItem(STORAGE_KEY);
			window.localStorage.removeItem(STEP_KEY);
		}
	}
}

export const planner = new PlannerStore();
