/**
 * Reactive theme store — tracks light / dark / system preference.
 * Mirrors the motionPreference pattern: call `init()` once from the root
 * layout `$effect`; thereafter the `.dark` class on <html> and the
 * resolved palette are kept in sync automatically.
 *
 * Usage:
 *   import { theme } from '$lib/stores/theme.svelte';
 *   theme.init();
 *   theme.mode          // 'light' | 'dark' | 'system'
 *   theme.resolved      // 'light' | 'dark'  (actual applied)
 */

type ThemeMode = 'light' | 'dark' | 'system';
const STORAGE_KEY = 'togetherly:theme';

class ThemeStore {
	mode = $state<ThemeMode>('system');
	resolved = $state<'light' | 'dark'>('light');
	#initialized = false;
	#mediaQuery: MediaQueryList | null = null;
	#mediaHandler: ((e: MediaQueryListEvent) => void) | null = null;

	/** Must be called once from the browser (root layout `$effect`). */
	init() {
		if (this.#initialized || typeof window === 'undefined') return;
		this.#initialized = true;

		// Restore saved preference
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved === 'light' || saved === 'dark' || saved === 'system') {
				this.mode = saved;
			}
		} catch {
			// Ignore
		}

		// Listen for system preference changes
		this.#mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
		this.#mediaHandler = () => this.#apply();
		this.#mediaQuery.addEventListener('change', this.#mediaHandler);

		this.#apply();
	}

	set(mode: ThemeMode) {
		this.mode = mode;
		try {
			localStorage.setItem(STORAGE_KEY, mode);
		} catch {
			// Ignore
		}
		this.#apply();
	}

	cycle() {
		const order: ThemeMode[] = ['light', 'dark', 'system'];
		const next = order[(order.indexOf(this.mode) + 1) % order.length];
		this.set(next);
	}

	#apply() {
		const dark = this.mode === 'dark' || (this.mode === 'system' && this.#mediaQuery?.matches);

		this.resolved = dark ? 'dark' : 'light';

		// Add transition class for smooth theme switch
		document.documentElement.classList.add('theme-transition');
		document.documentElement.classList.toggle('dark', dark);

		// Update PWA theme-color
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) {
			meta.setAttribute('content', dark ? '#0f1012' : '#FFF5F7');
		}

		// Remove transition class after animation completes
		setTimeout(() => {
			document.documentElement.classList.remove('theme-transition');
		}, 100);
	}
}

export const theme = new ThemeStore();
