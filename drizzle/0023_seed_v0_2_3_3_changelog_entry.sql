-- Seed the v0.2.3.3 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.3.3',
	'v0-2-3-3-together-christmas-platform',
	'Közös élmények, karácsonyi mód és platformfrissítés',
	'Megújult közös tér és tervezés, adventi naptár, kihívások és privát ajándéknyitás, valamint bővített adminisztrációs eszközök.',
	$$## Közös tér és tervezés

- A dashboard áttekinthetőbb kezdőoldallá alakult, külön belépési ponttal a Közös tervek, Galéria és Együtt felületekhez.
- A Közös tervek oldal a meglévő programokat közelgő, ötlet, teljesített és összes nézetekbe rendezi; a korábbi naptár, tervező és részletező oldalak továbbra is működnek.
- Az Együtt felületről érhetők el a páros élmények és a korábbi évek elmentett karácsonyfáinak, illetve adventi haladásának csak olvasható archívumai.

## Karácsonyi élmények és advent

- A karácsonyi mód november 15. és január 6. között automatikusan aktív, és a felhasználói beállításokban felülbírálható.
- A hóesés, dekorációk, fényfüzérek, hangok, animációk és értesítések megjelenése személyre szabható.
- Az adventi áttekintő 1–12. és 13–24. napokra lapozható, és az aktuális időszaknak megfelelő oldalt nyitja meg.
- Az elérhetőség a budapesti dátumhoz igazodik; a lezárt napok figyelmeztetést adnak, de nem fedik fel előre az ajándékot.
- Az adventi tartalmak egységes, animált és később újranyitható modalban jelennek meg, ünnepi illusztrációkkal és csillogó effektekkel.
- A karácsonyfa és a szezonális díszítés megújult; a hóesés követi a témát, az animációk pedig tiszteletben tartják a csökkentett mozgás beállítást.
- Az adminfelületen kezelhetők a karácsonyi tartalmak és az újrahasznosítható kihívásötletek.

## Kihívások, kívánságok és levelek

- A kihívások külön navigációs belépési pontot kaptak, résztvevőnként követhető teljesítéssel és korábbi kihívások áttekintésével.
- A múltbeli, be nem fejezett kihívások „Nem teljesült” állapotot mutatnak.
- A kívánságok és levelek az Együtt felületen érhetők el a meglévő páros adatfolyamatok használatával.

## Privát ajándéknyitás

- Az ajándékok bejövő és elküldött csoportban jelennek meg; a navigáció jelzi az új, még fel nem bontott ajándékok számát.
- A kapott ajándék tartalma a felbontásig rejtve marad, majd az adventi naptárhoz hasonló animált modalban bármikor újranyitható.
- A csokoládé, plüssmackó, virágcsokor, szerelmes üzenet, utalvány és egyedi ajándékok külön animált CSS-illusztrációt és csillogó effektusokat kaptak.
- Az értesítő email megnevezi a küldőt, de nem árulja el előre az ajándék típusát vagy üzenetét; a CTA és a tartalék hivatkozás láthatóbbá vált.

## Adminisztráció és technikai változások

- Az admin naplókezelő szűrhető, szintenként színezett XLSX exportot és auditnaplózást támogat.
- Az új karácsonyi beállítások és kihíváskatalógus adatbázis-migrációkkal kerülnek létrehozásra.
- A Playwright-alapú vizuális tesztelés és az XLSX exporthoz szükséges ExcelJS függőség bekerült.
- A csomag verziója 0.2.3.3-ra frissült.$$,
	'feature',
	'🎄',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-12-13 00:00:00',
	TIMESTAMP '2026-12-13 00:00:00',
	TIMESTAMP '2026-12-13 00:00:00'
)
ON CONFLICT ("slug") DO NOTHING;
