import type { SuggestionProvider, SuggestionProviderId } from './types';
import { RuleBasedSuggestionProvider } from './ruleBasedProvider';

const ruleBasedProvider = new RuleBasedSuggestionProvider();

/**
 * Returns the active suggestion provider. Only `'rule-based'` is implemented
 * today; the other provider ids exist so a future AI-backed implementation
 * (OpenAI/Claude/Gemini/Ollama/Mistral) can be dropped in behind the same
 * `SuggestionProvider` interface without touching any callers.
 */
export function getSuggestionProvider(
	providerId: SuggestionProviderId = 'rule-based'
): SuggestionProvider {
	switch (providerId) {
		case 'rule-based':
		default:
			return ruleBasedProvider;
	}
}

export type { DateSuggestion, SuggestionProvider, SuggestionProviderId } from './types';
