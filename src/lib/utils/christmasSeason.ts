export function isInChristmasSeason(date = new Date(), timezone = 'Europe/Budapest'): boolean {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: timezone,
		month: 'numeric',
		day: 'numeric'
	}).formatToParts(date);
	const month = Number(parts.find((part) => part.type === 'month')?.value);
	const day = Number(parts.find((part) => part.type === 'day')?.value);
	const value = month * 100 + day;
	return value >= 1115 || value <= 106;
}

export function isChristmasModeActive(mode: string | null | undefined, date = new Date()): boolean {
	return mode === 'enabled' || (mode !== 'disabled' && isInChristmasSeason(date));
}
