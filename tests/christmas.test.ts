import { test, expect } from 'bun:test';
import { isChristmasModeActive, isInChristmasSeason } from '../src/lib/utils/christmasSeason';

test('Christmas season starts November 15', () => {
	expect(isInChristmasSeason(new Date('2026-11-14T12:00:00Z'))).toBe(false);
	expect(isInChristmasSeason(new Date('2026-11-15T12:00:00Z'))).toBe(true);
});

test('Christmas season continues through January 6', () => {
	expect(isInChristmasSeason(new Date('2027-01-06T12:00:00Z'))).toBe(true);
	expect(isInChristmasSeason(new Date('2027-01-07T12:00:00Z'))).toBe(false);
});

test('ordinary months outside the seasonal window', () => {
	expect(isInChristmasSeason(new Date('2026-07-15T12:00:00Z'))).toBe(false);
});

test('Christmas mode follows the saved mode and seasonal date range', () => {
	const inSeason = new Date('2026-12-11T12:00:00Z');
	const offSeason = new Date('2026-07-15T12:00:00Z');
	expect(isChristmasModeActive('disabled', inSeason)).toBe(false);
	expect(isChristmasModeActive('auto', inSeason)).toBe(true);
	expect(isChristmasModeActive('enabled', offSeason)).toBe(true);
	expect(isChristmasModeActive('auto', offSeason)).toBe(false);
});
