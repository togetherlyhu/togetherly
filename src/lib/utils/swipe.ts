/**
 * Lightweight touch-swipe detection action for the wizard's step navigation.
 * Deliberately only reacts to touch/pen pointers (not mouse) so it never
 * interferes with dragging sliders or other pointer-based UI.
 */
export interface SwipeOptions {
	onSwipeLeft?: () => void;
	onSwipeRight?: () => void;
	/** Minimum horizontal distance, in px, required to count as a swipe. */
	threshold?: number;
}

export function swipe(node: HTMLElement, options: SwipeOptions) {
	let startX = 0;
	let startY = 0;
	let tracking = false;
	let current = options;

	function handleStart(event: PointerEvent) {
		if (event.pointerType === 'mouse') return;
		startX = event.clientX;
		startY = event.clientY;
		tracking = true;
	}

	function handleEnd(event: PointerEvent) {
		if (!tracking) return;
		tracking = false;

		const dx = event.clientX - startX;
		const dy = event.clientY - startY;
		const threshold = current.threshold ?? 60;

		if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.5) {
			if (dx < 0) current.onSwipeLeft?.();
			else current.onSwipeRight?.();
		}
	}

	function handleCancel() {
		tracking = false;
	}

	node.addEventListener('pointerdown', handleStart);
	node.addEventListener('pointerup', handleEnd);
	node.addEventListener('pointercancel', handleCancel);

	return {
		update(newOptions: SwipeOptions) {
			current = newOptions;
		},
		destroy() {
			node.removeEventListener('pointerdown', handleStart);
			node.removeEventListener('pointerup', handleEnd);
			node.removeEventListener('pointercancel', handleCancel);
		}
	};
}
