import ical from 'ical-generator';
import type { DatePlanInput } from '$lib/types/datePlan';
import { formatBudget } from '$lib/utils/currency';
import { config } from '../config/env';

const SLOT_DEFAULTS: Record<string, string> = {
	morning: '09:00',
	afternoon: '14:00',
	evening: '18:00',
	night: '21:00'
};

const EVENT_DURATION_MS = 3 * 60 * 60 * 1000;

function getEventTimes(plan: DatePlanInput) {
	const time = plan.preferredTimeExact ?? SLOT_DEFAULTS[plan.preferredTimeSlot] ?? '18:00';
	const [hours, minutes] = time.split(':').map(Number);

	const start = new Date(`${plan.preferredDate}T${time}:00`);
	start.setHours(hours, minutes, 0, 0);

	const end = new Date(start.getTime() + EVENT_DURATION_MS);

	return { start, end, time };
}

function getEventTitle(plan: DatePlanInput): string {
	return `Randi — ${plan.dateType === 'custom' ? 'Egyedi terv' : plan.dateType}`;
}

/**
 * Generate raw ICS content for a date plan.
 * Stored in the DB and served via the /api/calendar route for Apple Calendar.
 */
export function generateCalendarEvent(plan: DatePlanInput, planId: string): string {
	const { start, end } = getEventTimes(plan);

	const cal = ical({
		name: config.app.name,
		timezone: config.app.timezone,
		prodId: { company: 'Togetherly', product: 'Date Planner' }
	});

	cal.createEvent({
		id: planId,
		summary: getEventTitle(plan),
		description: buildDescription(plan, planId),
		start,
		end,
		timezone: config.app.timezone,
		url: `${config.app.baseUrl}/plan/success?planId=${planId}`
	});

	return cal.toString();
}

/**
 * Generate a Google Calendar "Add Event" URL.
 */
export function generateGoogleCalendarUrl(plan: DatePlanInput, planId: string): string {
	const { start, end } = getEventTimes(plan);

	const fmt = (d: Date) =>
		d
			.toISOString()
			.replace(/[-:]/g, '')
			.replace(/\.\d{3}/, '');

	const params = new URLSearchParams({
		action: 'TEMPLATE',
		text: getEventTitle(plan),
		dates: `${fmt(start)}/${fmt(end)}`,
		details: buildDescription(plan, planId),
		location: plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabadban',
		ctz: config.app.timezone
	});

	return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildDescription(plan: DatePlanInput, planId: string): string {
	const lines: string[] = [];

	lines.push(`Hangulat: ${plan.mood}`);
	lines.push(`Keret: ${formatBudget(plan.budget, plan.budgetCurrency ?? 'EUR')}`);

	if (plan.food === 'custom' && plan.foodCustom) {
		lines.push(`Étel: ${plan.foodCustom}`);
	} else {
		lines.push(`Étel: ${plan.food}`);
	}

	lines.push(`Időjárás: ${plan.weather}`);
	lines.push(
		`Utazás: max. ${plan.travelDistance === 'unlimited' ? 'bárhova' : `${plan.travelDistance} perc`}`
	);
	lines.push(`Öltözék: ${plan.dressCode}`);

	if (plan.notes) {
		lines.push(`\nMegjegyzés: ${plan.notes}`);
	}

	lines.push(`\nRészletek: ${config.app.baseUrl}/plan/success?planId=${planId}`);

	return lines.join('\n');
}
