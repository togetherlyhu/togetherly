import { isInChristmasSeason } from '$lib/utils/christmasSeason';

export type ChristmasMode = 'auto' | 'enabled' | 'disabled';

export interface ChristmasPreferences {
	mode: ChristmasMode;
	snowfall: boolean;
	decorations: boolean;
	fairyLights: boolean;
	soundEffects: boolean;
	backgroundMusic: boolean;
	magicParticles: boolean;
	animations: boolean;
	countdown: boolean;
	musicVolume: number;
	sfxVolume: number;
	christmasNotifications: boolean;
	quietHoursStart: string;
	quietHoursEnd: string;
	introSeen: boolean;
}

const STORAGE_KEY = 'togetherly:christmas';

const defaults: ChristmasPreferences = {
	mode: 'auto',
	snowfall: true,
	decorations: true,
	fairyLights: true,
	soundEffects: true,
	backgroundMusic: false,
	magicParticles: false,
	animations: true,
	countdown: false,
	musicVolume: 35,
	sfxVolume: 70,
	christmasNotifications: true,
	quietHoursStart: '22:00',
	quietHoursEnd: '08:00',
	introSeen: false
};

class ChristmasStore {
	preferences = $state<ChristmasPreferences>({ ...defaults });
	active = $state(false);
	#initialized = false;

	init() {
		if (this.#initialized || typeof window === 'undefined') return;
		this.#initialized = true;
		try {
			const saved = JSON.parse(
				localStorage.getItem(STORAGE_KEY) ?? '{}'
			) as Partial<ChristmasPreferences>;
			this.preferences = { ...defaults, ...saved };
		} catch {
			this.preferences = { ...defaults };
		}
		this.#applySchedule();
	}

	set(partial: Partial<ChristmasPreferences>) {
		this.preferences = { ...this.preferences, ...partial };
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.preferences));
		} catch {
			// Ignore storage restrictions.
		}
		this.#applySchedule();
	}

	#applySchedule() {
		this.active =
			this.preferences.mode === 'enabled' ||
			(this.preferences.mode === 'auto' && isInChristmasSeason());
		if (typeof document !== 'undefined') {
			document.documentElement.classList.toggle('christmas-mode', this.active);
		}
	}
}

export const christmas = new ChristmasStore();
