/**
 * Domain model for a single date plan, shared between the wizard (client),
 * the submit server action, the database layer, and the email/calendar
 * services. This is the "form data" shape — the DB row shape (with id /
 * createdAt / emailSentAt) lives in `$lib/server/db/schema`.
 *
 * Each enum is declared as a `const` array first so the allowed values have
 * exactly one source of truth, used both for the TypeScript union type and
 * for runtime validation in `$lib/utils/validation`.
 */

export const DATE_TYPE_VALUES = [
	'romantic-dinner',
	'coffee',
	'picnic',
	'cinema',
	'museum',
	'hiking',
	'bowling',
	'spa',
	'adventure',
	'surprise',
	'custom'
] as const;
export type DateType = (typeof DATE_TYPE_VALUES)[number];

export const MOOD_VALUES = [
	'cozy',
	'elegant',
	'adventurous',
	'funny',
	'relaxed',
	'luxury'
] as const;
export type Mood = (typeof MOOD_VALUES)[number];

export const TIME_SLOT_VALUES = ['morning', 'afternoon', 'evening', 'night'] as const;
export type TimeSlot = (typeof TIME_SLOT_VALUES)[number];

export const INDOOR_OUTDOOR_VALUES = ['indoor', 'outdoor'] as const;
export type IndoorOutdoor = (typeof INDOOR_OUTDOOR_VALUES)[number];

export const FOOD_PREFERENCE_VALUES = [
	'italian',
	'asian',
	'kfc',
	'desserts',
	'anything',
	'custom'
] as const;
export type FoodPreference = (typeof FOOD_PREFERENCE_VALUES)[number];

export const WEATHER_PREFERENCE_VALUES = ['sunny', 'rain', 'snow', 'no-preference'] as const;
export type WeatherPreference = (typeof WEATHER_PREFERENCE_VALUES)[number];

export const TRAVEL_DISTANCE_VALUES = ['15', '30', '60', 'unlimited'] as const;
export type TravelDistance = (typeof TRAVEL_DISTANCE_VALUES)[number];

export const DRESS_CODE_VALUES = ['casual', 'smart-casual', 'elegant', 'formal'] as const;
export type DressCode = (typeof DRESS_CODE_VALUES)[number];

export interface DatePlanInput {
	/** Optional custom title; auto-generated from dateType when omitted. */
	title?: string;
	dateType: DateType;
	dateTypeCustom: string | null;
	mood: Mood;
	budget: number;
	budgetCurrency: string;
	/** ISO date, e.g. "2026-08-14". */
	preferredDate: string;
	preferredTimeSlot: TimeSlot;
	/** 24h "HH:mm", only set when the visitor picks an exact time. */
	preferredTimeExact: string | null;
	indoorOutdoor: IndoorOutdoor;
	food: FoodPreference;
	foodCustom: string | null;
	weather: WeatherPreference;
	travelDistance: TravelDistance;
	dressCode: DressCode;
	surpriseLevel: number;
	notes: string | null;
}

export const BUDGET_MIN = 0;
export const BUDGET_MAX = 99999999;
export const BUDGET_STEP = 5;
export const SURPRISE_LEVEL_MIN = 0;
export const SURPRISE_LEVEL_MAX = 100;
export const NOTES_MAX_LENGTH = 600;
