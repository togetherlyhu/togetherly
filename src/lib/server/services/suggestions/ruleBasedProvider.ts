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
			title: 'Foglaljatok asztalt egy hangulatos kis helyre',
			description: 'Gyertyafény, halk zene — a lényeg, hogy csak ketten számítsatok egymásra.'
		},
		{
			title: 'Séta vacsora után, kéz a kézben',
			description: 'Egy rövid séta a csillagok alatt — ennél szebb lezárást nem is kívánhatnátok.'
		},
		{
			title: 'Desszert útközben, kettesben',
			description: 'Egy közös fagyi vagy egy szelet süti, mielőtt hazaballagnátok.'
		}
	],
	coffee: [
		{
			title: 'Válasszatok egy otthonos kávézót',
			description: 'Ahol órákig elbeszélgethettek, és közben csak nézhetitek egymást.'
		},
		{
			title: 'Fedezzetek fel egy közeli utcát',
			description: 'Kávé után egy kis felfedező séta — ki tudja, milyen kincsekre bukkantok.'
		}
	],
	picnic: [
		{
			title: 'Csomagoljatok kosarat, ketten',
			description: 'Gyümölcs, sajt, limonádé — és egy puha takaró a fűre, ahol csak ketten vagytok.'
		},
		{
			title: 'Keressetek egy szép kilátót vagy egy csendes parkot',
			description: 'A lényeg a nyugalom, a friss levegő, és hogy együtt lehessetek.'
		}
	],
	cinema: [
		{
			title: 'Nézzetek meg egy filmet, amire régóta készültök',
			description: 'A popcorn kötelező — ahogy az is, hogy közben fogjátok egymás kezét.'
		},
		{
			title: 'Beszéljétek meg egy kávé mellett',
			description: 'A film utáni beszélgetések néha jobbak, mint maga a film — főleg együtt.'
		}
	],
	museum: [
		{
			title: 'Fedezzetek fel egy kiállítást együtt',
			description: 'Válasszatok egy témát, ami mindkettőtöket érdekel.'
		},
		{
			title: 'Zárjátok az estét egy közeli kávézóban',
			description:
				'Beszéljétek át, mi tetszett a legjobban — kíváncsiak vagytok, mi fog meg benneteket.'
		}
	],
	hiking: [
		{
			title: 'Válasszatok egy könnyű túraútvonalat',
			description: 'A cél nem a csúcs, hanem hogy együtt lehessetek a természetben.'
		},
		{
			title: 'Vigyetek magatokkal egy kis elemózsiát',
			description: 'Egy kis piknik a túra közepén — feltölt, és közben csak élvezitek a pillanatot.'
		}
	],
	bowling: [
		{
			title: 'Foglaljatok pályát, fussatok egy meccset',
			description: 'Egy kis játékos versengés — kíváncsiak vagytok, ki nyer ma este.'
		},
		{
			title: 'Zárjátok egy közös vacsorával',
			description: 'A győztes választja a helyet — de ha akarjátok, osszátok a költségeket.'
		}
	],
	spa: [
		{
			title: 'Foglaljatok egy wellness délutánt, csak ketten',
			description: 'Szauna, medence, semmi teendő — csak pihenés, egymás mellett.'
		},
		{
			title: 'Zárjátok egy könnyű vacsorával',
			description: 'Valami könnyed, hogy tovább élvezzétek az estét — együtt.'
		}
	],
	adventure: [
		{
			title: 'Próbáljatok ki valami vadonatújat',
			description: 'Egy élmény, amit még egyikőtök sem próbált — de együtt igen.'
		},
		{
			title: 'Meséljétek el egymásnak, milyen volt',
			description: 'Egy közös kaland, amire még sokáig emlékeztek.'
		}
	],
	surprise: [
		{
			title: 'Bízzátok valaki másra a részleteket',
			description: 'A lényeg, hogy tényleg legyen benne meglepetés — nektek.'
		},
		{
			title: 'Legyen egy közös pillanat a vége',
			description: 'Egy apró gesztus, ami csak a tiétek — és ami még sokáig mosolyogtat majd.'
		}
	],
	custom: [
		{
			title: 'Ez a randi teljesen a tiétek',
			description: 'A megjegyzésetek alapján úgyis ti tudjátok a legjobban, mi illik hozzátok.'
		}
	]
};

const FOOD_ADDITIONS: Partial<Record<DatePlanInput['food'], DateSuggestion>> = {
	italian: {
		title: 'Olasz ízek',
		description: 'Egy jó tészta vagy pizza — biztosan találtok kedvest.'
	},
	asian: {
		title: 'Ázsiai ízek',
		description: 'Sushi, curry vagy ramen — válasszatok, amihez kedvetek van.'
	},
	kfc: {
		title: 'KFC',
		description: 'Csirkemell, bucket, zsemlék — egyszerű, de beválik.'
	},
	desserts: {
		title: 'Csak édesség',
		description: 'Mert a desszert a kedvenc rész mindenben!'
	}
};

const WEATHER_NOTES: Partial<Record<DatePlanInput['weather'], string>> = {
	sunny: 'A napsütés pont illik hozzátok — meleg és vidám.',
	rain: 'Ha esik, az sem baj — együtt úgyis minden varázslatos.',
	snow: 'Egy kis hó csak még romantikusabbá teszi — mint egy filmben.'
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
