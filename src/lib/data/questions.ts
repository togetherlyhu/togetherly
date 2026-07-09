/**
 * All Hungarian copy + option metadata for the questionnaire, written with a
 * warm, romantic, editorial tone — not a literal translation of the English
 * spec. Field types (slider/calendar/time/toggle/textarea) are wired up
 * directly in the wizard route; this file only holds copy and option lists.
 */
import type { ComponentType } from 'svelte';
import {
	UtensilsCrossed,
	Sandwich,
	Clapperboard,
	Landmark,
	CircleDot,
	Sparkles,
	Compass,
	Gift,
	Wand,
	Flame,
	Wine,
	Laugh,
	Waves,
	Gem,
	Pizza,
	Soup,
	IceCreamBowl,
	Shuffle,
	Sun,
	CloudRain,
	Snowflake,
	CloudSun,
	Footprints,
	Bike,
	Car,
	Plane,
	Shirt,
	Watch,
	Crown,
	Sunrise,
	Sunset,
	Moon,
	Heart,
	Euro,
	Calendar,
	Clock,
	House,
	CloudSun as WeatherIcon,
	MapPin,
	MessageCircle
} from 'lucide-svelte';
import type {
	DateType,
	Mood,
	FoodPreference,
	WeatherPreference,
	TravelDistance,
	DressCode,
	TimeSlot
} from '$lib/types/datePlan';
import type { QuestionStepId } from '$lib/types/wizard';

export interface OptionConfig<T extends string> {
	value: T;
	label: string;
	icon: ComponentType;
}

export const DATE_TYPE_OPTIONS: OptionConfig<DateType>[] = [
	{ value: 'romantic-dinner', label: 'Romantikus vacsora', icon: UtensilsCrossed },
	{ value: 'picnic', label: 'Piknik a szabadban', icon: Sandwich },
	{ value: 'cinema', label: 'Mozizás', icon: Clapperboard },
	{ value: 'museum', label: 'Múzeum vagy kiállítás', icon: Landmark },
	{ value: 'bowling', label: 'Bowlingozás', icon: CircleDot },
	{ value: 'spa', label: 'Wellness és pihenés', icon: Sparkles },
	{ value: 'adventure', label: 'Kaland, valami vadonatúj', icon: Compass },
	{ value: 'surprise', label: 'Lepj meg valamivel!', icon: Gift },
	{ value: 'custom', label: 'Valami egészen más', icon: Wand }
];

export const MOOD_OPTIONS: OptionConfig<Mood>[] = [
	{ value: 'cozy', label: 'Meghitt és otthonos', icon: Flame },
	{ value: 'elegant', label: 'Elegáns', icon: Wine },
	{ value: 'adventurous', label: 'Kalandos', icon: Compass },
	{ value: 'funny', label: 'Vidám és laza', icon: Laugh },
	{ value: 'relaxed', label: 'Nyugodt', icon: Waves },
	{ value: 'luxury', label: 'Luxus élmény', icon: Gem }
];

export const FOOD_OPTIONS: OptionConfig<FoodPreference>[] = [
	{ value: 'italian', label: 'Olasz konyha', icon: Pizza },
	{ value: 'asian', label: 'Ázsiai ízek', icon: Soup },
	{ value: 'kfc', label: 'KFC', icon: Flame },
	{ value: 'desserts', label: 'Csak édesség', icon: IceCreamBowl },
	{ value: 'anything', label: 'Bármi jöhet', icon: Shuffle },
	{ value: 'custom', label: 'Egyéni kívánság', icon: Wand }
];

export const WEATHER_OPTIONS: OptionConfig<WeatherPreference>[] = [
	{ value: 'sunny', label: 'Napsütés', icon: Sun },
	{ value: 'rain', label: 'Esős hangulat', icon: CloudRain },
	{ value: 'snow', label: 'Hóesés', icon: Snowflake },
	{ value: 'no-preference', label: 'Mindegy, veled bármi jó', icon: CloudSun }
];

export const TRAVEL_DISTANCE_OPTIONS: OptionConfig<TravelDistance>[] = [
	{ value: '15', label: 'Max. 15 perc', icon: Footprints },
	{ value: '30', label: 'Max. 30 perc', icon: Bike },
	{ value: '60', label: 'Max. 1 óra', icon: Car },
	{ value: 'unlimited', label: 'Bárhova elmegyünk', icon: Plane }
];

export const DRESS_CODE_OPTIONS: OptionConfig<DressCode>[] = [
	{ value: 'casual', label: 'Laza, kényelmes', icon: Shirt },
	{ value: 'smart-casual', label: 'Igényes hétköznapi', icon: Watch },
	{ value: 'elegant', label: 'Elegáns', icon: Wine },
	{ value: 'formal', label: 'Ünnepélyes', icon: Crown }
];

export const TIME_SLOT_OPTIONS: OptionConfig<TimeSlot>[] = [
	{ value: 'morning', label: 'Reggel', icon: Sunrise },
	{ value: 'afternoon', label: 'Délután', icon: Sun },
	{ value: 'evening', label: 'Este', icon: Sunset },
	{ value: 'night', label: 'Éjszaka', icon: Moon }
];

export interface QuestionCopy {
	title: string;
	subtitle: string;
	icon: ComponentType;
}

export const QUESTION_COPY: Record<QuestionStepId, QuestionCopy> = {
	dateType: {
		title: 'Nyuszim, milyen randira vágysz?',
		subtitle: 'Gondolj arra, mi az, ami most a legjobban melengetné a szíved — és neked indulok.',
		icon: Heart
	},
	mood: {
		title: 'Milyen hangulatba hozzalak, manó?',
		subtitle: 'Te döntöd el, mi legyen az este lelke — a többit majd szépen köré építem.',
		icon: Sparkles
	},
	budget: {
		title: 'Mennyit szánjunk erre az estére?',
		subtitle: 'Csak azért kérem, hogy tudjam, meddig álmodozhatok — nincs rossz válasz, ígérem.',
		icon: Euro
	},
	preferredDate: {
		title: 'Mikor legyen a mi napunk?',
		subtitle: 'Nézd meg a naptárban, mikor tudsz velem lenni — és azt a napot kiveszem magamnak.',
		icon: Calendar
	},
	preferredTime: {
		title: 'Mikor a legjobb neked együtt?',
		subtitle:
			'Válassz egy hangulatot, vagy mondd meg a pontos időt, ha már tudod — én alkalmazkodom.',
		icon: Clock
	},
	indoorOutdoor: {
		title: 'Négy fal között, vagy a szabadban?',
		subtitle: 'Otthon melegben, vagy inkább a friss levegőn legyünk együtt?',
		icon: House
	},
	food: {
		title: 'Mit együnk, husi?',
		subtitle:
			'Mondd, mi az, amire most megkívánnád — azért dolgozom, hogy a fogadra való kerüljön.',
		icon: UtensilsCrossed
	},
	weather: {
		title: 'Milyen idő legyen, hogy jól érezzük magunkat?',
		subtitle: 'Ha van kedvenc időjárásod egy sétához vagy egy meghitt estéhez, most megmondhatod.',
		icon: WeatherIcon
	},
	travelDistance: {
		title: 'Mennyire menjünk messzire?',
		subtitle: 'Addig megyek, ahova te akarod — de azért jó tudni, meddig.',
		icon: MapPin
	},
	dressCode: {
		title: 'Miben legyünk szépek, nyuszim?',
		subtitle: 'Kényelmes cucc, vagy csillogjunk egy kicsit? Rád bízom, drágám.',
		icon: Shirt
	},
	surpriseLevel: {
		title: 'Mennyire leplezzem le magam?',
		subtitle:
			'Bal oldalon mindent előre tudsz, jobb oldalon fogalmad sem lesz, mi vár — de bármelyiket választhatod, én örülni fogok.',
		icon: Gift
	},
	notes: {
		title: 'Szólj, ha van még valami, manó!',
		subtitle: 'Egy titkos kívánság, egy közös emlék, vagy bármi, ami eszedbe jut — itt a helye.',
		icon: MessageCircle
	}
};

export const QUESTION_STEP_ORDER: QuestionStepId[] = [
	'dateType',
	'mood',
	'budget',
	'preferredDate',
	'preferredTime',
	'indoorOutdoor',
	'food',
	'weather',
	'travelDistance',
	'dressCode',
	'surpriseLevel',
	'notes'
];

/** Looks up the Hungarian label for an option value, used on the review screen. */
export function findOptionLabel<T extends string>(
	options: OptionConfig<T>[],
	value: T | null | undefined
): string {
	return options.find((option) => option.value === value)?.label ?? '—';
}

/** A short, warm description of what a given surprise-level slider value means. */
export function describeSurpriseLevel(value: number): string {
	if (value < 34) return 'Szólj előre, mi vár rám — szeretek felkészülni';
	if (value < 67) return 'Kicsit lepjetek meg — legyen benne egy kis csavar';
	return 'Teljesen lephetsz meg — semmit nem akarok tudni, csak bízom benned';
}
