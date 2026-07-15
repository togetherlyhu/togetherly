/** Currency formatting, Hungarian locale. */

const CURRENCY_SYMBOLS: Record<string, string> = {
	EUR: '€',
	USD: '$',
	HUF: 'Ft',
	GBP: '£',
	CHF: 'Fr.'
};

const CURRENCY_FORMATTERS: Record<string, Intl.NumberFormat> = {};

function getFormatter(currency: string): Intl.NumberFormat {
	if (!CURRENCY_FORMATTERS[currency]) {
		CURRENCY_FORMATTERS[currency] = new Intl.NumberFormat('hu-HU', {
			style: 'currency',
			currency,
			maximumFractionDigits: currency === 'HUF' ? 0 : 2
		});
	}
	return CURRENCY_FORMATTERS[currency];
}

export function formatBudget(amount: number, currency: string = 'EUR'): string {
	try {
		return getFormatter(currency).format(amount);
	} catch {
		const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
		return `${amount} ${symbol}`;
	}
}

export function formatEuro(amount: number): string {
	return formatBudget(amount, 'EUR');
}

export const CURRENCY_OPTIONS = [
	{ value: 'EUR', label: 'Euro (€)' },
	{ value: 'USD', label: 'Dollár ($)' },
	{ value: 'HUF', label: 'Forint (Ft)' },
	{ value: 'GBP', label: 'Font (£)' },
	{ value: 'CHF', label: 'Frank (Fr.)' }
];
