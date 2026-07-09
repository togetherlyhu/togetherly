/**
 * Tracks the user's `prefers-reduced-motion` preference reactively so
 * components can gate non-essential animation (Motion One tweens, floating
 * hearts, confetti, background blobs) without re-implementing the media
 * query check everywhere.
 *
 * Usage:
 *   import { motionPreference } from '$lib/stores/motionPreference.svelte';
 *   if (!motionPreference.reduced) { ...play animation... }
 */
class MotionPreferenceStore {
	reduced = $state(false);
	#initialized = false;

	/** Must be called once from the browser (root layout `$effect`). */
	init() {
		if (this.#initialized || typeof window === 'undefined') return;
		this.#initialized = true;

		const query = window.matchMedia('(prefers-reduced-motion: reduce)');
		this.reduced = query.matches;
		query.addEventListener('change', (event) => {
			this.reduced = event.matches;
		});
	}
}

export const motionPreference = new MotionPreferenceStore();
