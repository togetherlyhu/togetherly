import type { DatePlanInput } from './datePlan';

/** The wizard's in-progress answers — every field starts out unset. */
export type WizardAnswers = Partial<DatePlanInput>;

export type QuestionStepId =
	| 'dateType'
	| 'mood'
	| 'budget'
	| 'preferredDate'
	| 'preferredTime'
	| 'indoorOutdoor'
	| 'food'
	| 'weather'
	| 'travelDistance'
	| 'dressCode'
	| 'surpriseLevel'
	| 'notes';

/** The review step comes after every question step. */
export type WizardStepId = QuestionStepId | 'review';
