import type { DatePlanInput } from '$lib/types/datePlan';
import type { DateSuggestion, SuggestionProvider } from './types';

/**
 * Simple, deterministic rule-based recommendation logic — e.g. a romantic
 * dinner naturally leads to an Italian-restaurant suggestion, a walk
 * together, then dessert. No external calls, no randomness beyond the
 * visitor's own answers.
 */
const BASE_FLOWS: Record<DatePlanInput['dateType'], DateSuggestion[]> = {
	'romantic-dinner': [
		{
			title: 'Foglaljunk asztalt egy hangulatos kis helyre',
			description: 'Gyertyafény, halk zene — a lényeg, hogy csak mi ketten számítsunk.'
		},
		{
			title: 'Séta vacsora után, kéz a kézben',
			description: 'Egy rövid séta a csillagok alatt — ennél szebb lezárást nem is kívánhatnánk.'
		},
		{
			title: 'Desszert útközben, kettesben',
			description: 'Egy közös fagyi vagy egy szelet süti, mielőtt hazaballagnánk.'
		}
	],
	coffee: [
		{
			title: 'Válasszunk egy otthonos kávézót',
			description: 'Ahol órákig elbeszélgethetünk, és közben csak nézhetjük egymást.'
		},
		{
			title: 'Fedezzünk fel egy közeli utcát',
			description: 'Kávé után egy kis felfedező séta — ki tudja, milyen kincsekre bukkanunk.'
		}
	],
	picnic: [
		{
			title: 'Csomagoljunk kosarat, csak neked, csak nekem',
			description:
				'Gyümölcs, sajt, limonádé — és egy puha takaró a fűre, ahol csak mi ketten vagyunk.'
		},
		{
			title: 'Keressünk egy szép kilátót vagy egy csendes parkot',
			description: 'A lényeg a nyugalom, a friss levegő, és hogy együtt lehessünk.'
		}
	],
	cinema: [
		{
			title: 'Nézzünk meg egy filmet, amire régóta készülünk',
			description: 'A popcorn kötelező — ahogy az is, hogy közben fogjuk egymás kezét.'
		},
		{
			title: 'Beszéljük meg egy kávé mellett',
			description: 'A film utáni beszélgetések néha jobbak, mint maga a film — főleg veled.'
		}
	],
	museum: [
		{
			title: 'Fedezzünk fel egy kiállítást együtt',
			description: 'Válasszunk egy témát, ami mindkettőnket érdekel.'
		},
		{
			title: 'Zárjuk az estét egy közeli kávézóban',
			description:
				'Beszéljük át, mi tetszett a legjobban — kíváncsi vagyok, mi fog meg a legjobban.'
		}
	],
	hiking: [
		{
			title: 'Válasszunk egy könnyű túraútvonalat',
			description: 'A cél nem a csúcs, hanem hogy együtt lehessünk a természetben.'
		},
		{
			title: 'Vigyünk magunkkal egy kis elemózsiát',
			description: 'Egy kis piknik a túra közepén — feltölt, és közben csak élvezzük a pillanatot.'
		}
	],
	bowling: [
		{
			title: 'Foglaljunk pályát, fussunk egy meccset',
			description: 'Egy kis játékos versengés — kíváncsi vagyok, ki nyer ma este.'
		},
		{
			title: 'Zárjuk egy közös vacsorával',
			description: 'A győztes választja a helyet — de ha akarod, én fizetem.'
		}
	],
	spa: [
		{
			title: 'Foglaljunk egy wellness délutánt, csak kettőnkre',
			description: 'Szauna, medence, semmi teendő — csak pihenés, egymás mellett.'
		},
		{
			title: 'Zárjuk egy könnyű vacsorával',
			description: 'Valami könnyed, hogy tovább élvezhessük az estét — együtt.'
		}
	],
	adventure: [
		{
			title: 'Próbáljunk ki valami vadonatújat',
			description: 'Egy élmény, amit még egyikőnk sem próbált — de együtt igen.'
		},
		{
			title: 'Meséljük el egymásnak, milyen volt',
			description: 'Egy közös kaland, amire még sokáig emlékezünk.'
		}
	],
	surprise: [
		{
			title: 'Bízzuk valaki másra a részleteket',
			description: 'A lényeg, hogy tényleg legyen benne meglepetés — neked.'
		},
		{
			title: 'Legyen egy közös pillanat a vége',
			description: 'Egy apró gesztus, ami csak a miénk — és ami még sokáig mosolyogtat majd.'
		}
	],
	custom: [
		{
			title: 'Ez a randi teljesen a miénk',
			description: 'A megjegyzésed alapján úgyis te tudod a legjobban, mi illik hozzánk.'
		}
	]
};

const FOOD_ADDITIONS: Partial<Record<DatePlanInput['food'], DateSuggestion>> = {
	italian: { title: 'Olasz ízek', description: 'Egy jó tészta vagy pizza — tudom, hogy imádod.' },
	asian: {
		title: 'Ázsiai ízek',
		description: 'Sushi, curry vagy ramen — válaszd, amihez kedved van.'
	},
	kfc: {
		title: 'KFC',
		description: 'Csirkemell, bucket, zsemlék — tudom, hogy szereted.'
	},
	desserts: {
		title: 'Csak édesség',
		description: 'Hiszen tudom, hogy a desszert a kedvenc részed mindenben!'
	}
};

const WEATHER_NOTES: Partial<Record<DatePlanInput['weather'], string>> = {
	sunny: 'A napsütés pont illik hozzánk — meleg és vidám, akárcsak te. ♥',
	rain: 'Ha esik, az sem baj — együtt úgyis minden varázslatos.',
	snow: 'Egy kis hó csak még romantikusabbá teszi — mint egy filmben, veled.'
};

export class RuleBasedSuggestionProvider implements SuggestionProvider {
	readonly id = 'rule-based' as const;

	async generateSuggestions(input: DatePlanInput): Promise<DateSuggestion[]> {
		const suggestions = [...BASE_FLOWS[input.dateType]];

		const foodAddition = FOOD_ADDITIONS[input.food];
		if (foodAddition && input.dateType !== 'custom') {
			suggestions.splice(1, 0, foodAddition);
		}

		const weatherNote = WEATHER_NOTES[input.weather];
		if (weatherNote) {
			suggestions.push({ title: 'Egy kis plusz', description: weatherNote });
		}

		return suggestions;
	}
}
