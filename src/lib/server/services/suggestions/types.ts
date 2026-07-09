import type { DatePlanInput } from '$lib/types/datePlan';

export interface DateSuggestion {
	title: string;
	description: string;
}

/**
 * Only 'rule-based' is implemented today. The other ids are reserved so a
 * future AI-backed provider can be added later without changing this
 * interface or any of its callers.
 */
export type SuggestionProviderId =
	'rule-based' | 'openai' | 'claude' | 'gemini' | 'ollama' | 'mistral';

export interface SuggestionProvider {
	readonly id: SuggestionProviderId;
	generateSuggestions(input: DatePlanInput): Promise<DateSuggestion[]>;
}
