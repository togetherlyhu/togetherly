export type BillingInterval = 'monthly' | 'yearly';

export interface PricingPlan {
	monthly: number;
	yearly: number;
}

export const PLUS_PRICING: PricingPlan = {
	monthly: 1290,
	yearly: 13090
};

export const SAVINGS_PERCENT = 15;

export function formatHuf(amount: number): string {
	return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' Ft';
}
