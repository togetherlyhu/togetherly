/** EUR currency formatting, Hungarian locale. */

const EUR_FORMATTER = new Intl.NumberFormat('hu-HU', {
	style: 'currency',
	currency: 'EUR',
	maximumFractionDigits: 0
});

export function formatEuro(amount: number): string {
	return EUR_FORMATTER.format(amount);
}
