/**
 * Manual, dependency-free validation for the submit server action (no Zod).
 * The wizard UI already prevents most invalid states client-side — this is
 * the server-side safety net for tampered or malformed requests.
 */
import {
	DATE_TYPE_VALUES,
	MOOD_VALUES,
	TIME_SLOT_VALUES,
	INDOOR_OUTDOOR_VALUES,
	FOOD_PREFERENCE_VALUES,
	WEATHER_PREFERENCE_VALUES,
	TRAVEL_DISTANCE_VALUES,
	DRESS_CODE_VALUES,
	BUDGET_MIN,
	BUDGET_MAX,
	SURPRISE_LEVEL_MIN,
	SURPRISE_LEVEL_MAX,
	NOTES_MAX_LENGTH,
	type DatePlanInput
} from '$lib/types/datePlan';
import { todayIsoDate } from './date';

export interface ValidationError {
	field: string;
	message: string;
}

export type ValidationResult =
	{ success: true; data: DatePlanInput } | { success: false; errors: ValidationError[] };

type RawInput = Record<string, FormDataEntryValue | null>;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
	return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function asString(value: FormDataEntryValue | null): string {
	return typeof value === 'string' ? value.trim() : '';
}

export function validateDatePlanInput(raw: RawInput): ValidationResult {
	const errors: ValidationError[] = [];

	const dateType = asString(raw.dateType);
	if (!isOneOf(dateType, DATE_TYPE_VALUES)) {
		errors.push({ field: 'dateType', message: 'Válassz egy randitípust.' });
	}
	const dateTypeCustom = asString(raw.dateTypeCustom);
	if (dateType === 'custom' && dateTypeCustom.length === 0) {
		errors.push({ field: 'dateTypeCustom', message: 'Írd le, milyen randira gondolsz.' });
	}

	const mood = asString(raw.mood);
	if (!isOneOf(mood, MOOD_VALUES)) {
		errors.push({ field: 'mood', message: 'Válassz egy hangulatot.' });
	}

	const budgetRaw = asString(raw.budget);
	const budget = Number(budgetRaw);
	if (!budgetRaw || !Number.isFinite(budget) || budget < BUDGET_MIN || budget > BUDGET_MAX) {
		errors.push({
			field: 'budget',
			message: `A keretnek ${BUDGET_MIN} és ${BUDGET_MAX} között kell lennie.`
		});
	}

	const budgetCurrency = asString(raw.budgetCurrency) || 'EUR';

	const preferredDate = asString(raw.preferredDate);
	if (!ISO_DATE_PATTERN.test(preferredDate)) {
		errors.push({ field: 'preferredDate', message: 'Válassz egy dátumot a naptárból.' });
	} else if (preferredDate < todayIsoDate()) {
		errors.push({ field: 'preferredDate', message: 'A dátum nem lehet a múltban.' });
	}

	const preferredTimeSlot = asString(raw.preferredTimeSlot);
	if (!isOneOf(preferredTimeSlot, TIME_SLOT_VALUES)) {
		errors.push({ field: 'preferredTimeSlot', message: 'Válassz egy napszakot.' });
	}

	const preferredTimeExactRaw = asString(raw.preferredTimeExact);
	const preferredTimeExact = preferredTimeExactRaw.length > 0 ? preferredTimeExactRaw : null;
	if (preferredTimeExact && !TIME_PATTERN.test(preferredTimeExact)) {
		errors.push({
			field: 'preferredTimeExact',
			message: 'Adj meg egy érvényes időpontot (ÓÓ:PP).'
		});
	}

	const indoorOutdoor = asString(raw.indoorOutdoor);
	if (!isOneOf(indoorOutdoor, INDOOR_OUTDOOR_VALUES)) {
		errors.push({
			field: 'indoorOutdoor',
			message: 'Válaszd ki, fedél alatt vagy a szabadban legyen.'
		});
	}

	const food = asString(raw.food);
	if (!isOneOf(food, FOOD_PREFERENCE_VALUES)) {
		errors.push({ field: 'food', message: 'Válassz egy konyhát.' });
	}
	const foodCustom = asString(raw.foodCustom);
	if (food === 'custom' && foodCustom.length === 0) {
		errors.push({ field: 'foodCustom', message: 'Írd le, mire vágysz.' });
	}

	const weather = asString(raw.weather);
	if (!isOneOf(weather, WEATHER_PREFERENCE_VALUES)) {
		errors.push({ field: 'weather', message: 'Válassz egy időjárás-preferenciát.' });
	}

	const travelDistance = asString(raw.travelDistance);
	if (!isOneOf(travelDistance, TRAVEL_DISTANCE_VALUES)) {
		errors.push({ field: 'travelDistance', message: 'Válaszd ki, meddig mennétek el.' });
	}

	const dressCode = asString(raw.dressCode);
	if (!isOneOf(dressCode, DRESS_CODE_VALUES)) {
		errors.push({ field: 'dressCode', message: 'Válassz egy stílust.' });
	}

	const surpriseLevelRaw = asString(raw.surpriseLevel);
	const surpriseLevel = Number(surpriseLevelRaw);
	if (
		!surpriseLevelRaw ||
		!Number.isFinite(surpriseLevel) ||
		surpriseLevel < SURPRISE_LEVEL_MIN ||
		surpriseLevel > SURPRISE_LEVEL_MAX
	) {
		errors.push({ field: 'surpriseLevel', message: 'A meglepetés-szint nem érvényes.' });
	}

	const notesRaw = asString(raw.notes);
	if (notesRaw.length > NOTES_MAX_LENGTH) {
		errors.push({
			field: 'notes',
			message: `A megjegyzés legfeljebb ${NOTES_MAX_LENGTH} karakter lehet.`
		});
	}
	const notes = notesRaw.length > 0 ? notesRaw : null;

	const titleRaw = asString(raw.title);
	const title = titleRaw.length > 0 ? titleRaw : undefined;

	if (errors.length > 0) {
		return { success: false, errors };
	}

	return {
		success: true,
		data: {
			title,
			dateType: dateType as DatePlanInput['dateType'],
			dateTypeCustom: dateType === 'custom' ? dateTypeCustom : null,
			mood: mood as DatePlanInput['mood'],
			budget,
			budgetCurrency,
			preferredDate,
			preferredTimeSlot: preferredTimeSlot as DatePlanInput['preferredTimeSlot'],
			preferredTimeExact,
			indoorOutdoor: indoorOutdoor as DatePlanInput['indoorOutdoor'],
			food: food as DatePlanInput['food'],
			foodCustom: food === 'custom' ? foodCustom : null,
			weather: weather as DatePlanInput['weather'],
			travelDistance: travelDistance as DatePlanInput['travelDistance'],
			dressCode: dressCode as DatePlanInput['dressCode'],
			surpriseLevel,
			notes
		}
	};
}
