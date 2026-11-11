import { test, expect } from 'bun:test';
import { formatHuf, PLUS_PRICING, SAVINGS_PERCENT } from '../src/lib/config/pricing';

test('Plus pricing values', () => {
	expect(PLUS_PRICING.monthly).toBe(1290);
	expect(PLUS_PRICING.yearly).toBe(13090);
	expect(SAVINGS_PERCENT).toBe(15);
});

test('formatHuf formats HUF amounts', () => {
	expect(formatHuf(1290)).toBe('1.290 Ft');
	expect(formatHuf(13090)).toBe('13.090 Ft');
});
