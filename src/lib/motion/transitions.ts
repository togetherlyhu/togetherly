import { cubicOut, quintOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import { DURATION_MS } from './easings';

/** Re-exported so the rest of the app never imports `svelte/easing` directly. */
export const easeOut = quintOut;
export const easeInOut = cubicOut;

export interface SlideFadeParams {
	/** 1 = entering from the right (advancing), -1 = entering from the left (going back). */
	direction: 1 | -1;
	duration?: number;
	distance?: number;
}

/**
 * Directional slide + fade used for the questionnaire's step-to-step
 * transitions. Svelte's built-in `fly` doesn't support flipping direction
 * based on navigation intent, so this is a small custom transition.
 */
export function slideFade(_node: Element, params: SlideFadeParams): TransitionConfig {
	const { direction, duration = DURATION_MS.slow, distance = 48 } = params;
	return {
		duration,
		easing: quintOut,
		css: (t, u) => `
			position: absolute;
			inset: 0;
			transform: translateX(${direction * distance * u}px);
			opacity: ${t};
		`
	};
}

/** Gentle pop used for cards, dialogs and toasts. */
export function popIn(_node: Element, params: { duration?: number; delay?: number } = {}) {
	const { duration = DURATION_MS.base, delay = 0 } = params;
	return {
		duration,
		delay,
		easing: quintOut,
		css: (t: number) => `
			transform: scale(${0.94 + 0.06 * t});
			opacity: ${t};
		`
	};
}
