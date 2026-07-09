/**
 * Shared motion constants used across the app so every animated element
 * (CSS transitions, Svelte transitions, Motion One tweens) feels consistent.
 *
 * The bezier curves are tuned to feel like Apple's UIKit "ease out" curve —
 * a quick start with a long, soft deceleration — rather than the more
 * mechanical Material Design curves.
 */

/** Cubic-bezier curves for Motion One (accepts raw bezier arrays). */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1];

/** Spring preset for Motion One, used for playful, physical motion. */
export const SPRING_SOFT = { type: 'spring' as const, stiffness: 260, damping: 26, mass: 0.9 };
export const SPRING_BOUNCY = { type: 'spring' as const, stiffness: 320, damping: 18, mass: 0.8 };

/** Duration scale, in seconds (Motion One) — mirrored in ms for CSS/Svelte. */
export const DURATION = {
	fast: 0.15,
	base: 0.28,
	slow: 0.45,
	celebration: 0.7
} as const;

export const DURATION_MS = {
	fast: DURATION.fast * 1000,
	base: DURATION.base * 1000,
	slow: DURATION.slow * 1000,
	celebration: DURATION.celebration * 1000
} as const;
