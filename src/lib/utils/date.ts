/** Hungarian date/time formatting helpers. All times are 24h, no AM/PM. */

const HU_LOCALE = 'hu-HU';

/** e.g. "2026. augusztus 14., péntek" */
export function formatHungarianDateLong(isoDate: string): string {
	const date = new Date(`${isoDate}T00:00:00`);
	return new Intl.DateTimeFormat(HU_LOCALE, {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		weekday: 'long'
	}).format(date);
}

/** e.g. "2026. augusztus 14." */
export function formatHungarianDateShort(isoDate: string): string {
	const date = new Date(`${isoDate}T00:00:00`);
	return new Intl.DateTimeFormat(HU_LOCALE, {
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	}).format(date);
}

/** Normalizes a "H:mm" / "HH:mm" string to zero-padded 24h "HH:mm". */
export function formatTime24(time: string): string {
	const [hours, minutes] = time.split(':');
	return `${hours.padStart(2, '0')}:${(minutes ?? '00').padStart(2, '0')}`;
}

/** Today's date as an ISO "yyyy-mm-dd" string, in the local timezone. */
export function todayIsoDate(): string {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	const day = String(now.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
