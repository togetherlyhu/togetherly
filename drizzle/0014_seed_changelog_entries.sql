-- Import the releases documented in CHANGELOG.md so that they are visible in the in-app changelog.
-- Slugs are unique and make this safe when a database is provisioned more than once.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES
	(
		'0.2.0', 'v0-2-0-redesigned-interface-media-and-admin-tools',
		'Újratervezett felület, médiafolyamatok és admin eszközök',
		'Új galéria- és feltöltési folyamat, egységes design tokenek, fejlettebb tervező és kibővített admin eszköztár.',
		$$## Galéria és feltöltés

- Központi feltöltési sor, amelyet a galéria és az emlékek oldala is használ
- Idővonalas galéria, tömeges kijelölés, drag-and-drop, újrapróbálás és megszakítás
- Új Lightbox képekhez és videókhoz, navigációval és letöltéssel
- Fájlvalidálás, képfeldolgozás, videófeldolgozás, feldolgozási sor és tárhelykvóta támogatás

## Tervező és dashboard

- Finomított lépésváltások és teljes szélességű naptár a randitervezőben
- Új visszaszámláló, aktivitási statisztika, kapcsolat-idővonal, PageHeader és Breadcrumb

## Adminisztráció

- Felhasználó- és szerepkörkezelés, analitika, meghívók, rendszerállapot és fájlkezelés
- Globális admin keresés, CSV naplóexport és új parancspaletta

## Felület, hozzáférhetőség és javítások

- Design tokenekre átállított világos és sötét felület
- Fókuszcsapda a dialógusokban, kijavított Svelte figyelmeztetések és friss SEO metaadatok
- Megbízhatóbb feltöltési sor és 429 esetén visszalépéses újrapróbálás
- Javított videó-előnézet, Lightbox elrendezés, galéria oldalméret és törlés ikon viselkedése$$,
		'improvement', '🚀', 'published', true, false, false,
		TIMESTAMP '2026-11-10 15:20:09', TIMESTAMP '2026-11-10 15:20:09', TIMESTAMP '2026-11-10 15:20:09'
	),
	(
		'0.1.2', 'v0-1-2-code-quality-and-lint-fixes',
		'Kódminőség és lint javítások',
		'ESLint, svelte-check és formázási javítások a stabilabb fejlesztői alapokért.',
		$$## Technikai változások

- 121 ESLint hiba javítása: nem használt importok, változók és propok eltávolítása
- Kulcsok az each blokkokhoz, típusos admin service, SvelteSet és helyes Svelte 5 runes használat
- 29 svelte-check figyelmeztetés javítása, beleértve a form state, a11y és CSS kompatibilitási problémákat
- Prettier futtatása 63 fájlon a következetes kódstílusért$$,
		'infrastructure', '🏗️', 'published', false, false, false,
		TIMESTAMP '2026-07-03 12:00:00', TIMESTAMP '2026-07-03 12:00:00', TIMESTAMP '2026-07-03 12:00:00'
	),
	(
		'0.1.1', 'v0-1-1-device-information-and-ui-improvements',
		'Eszközinformáció és UI fejlesztések',
		'Eszközinformációs emailek, egyszerűbb navigáció és changelog fejlesztések.',
		$$## Új funkciók

- Eszközinformáció a bejelentkezési emailekben: IP, böngésző, operációs rendszer és hozzávetőleges hely
- GeoIP keresés időkorláttal és User-Agent elemzés a fő böngészőkhöz és platformokhoz

## Felület

- Egyszerűsített alsó navigáció, új Frissítések menüpont és javított aktív állapot
- Lebegő témaváltó a teljes alkalmazásban
- Admin oldalsáv kijelentkezési gombbal
- Egyszerűsített changelog oldal dinamikus vissza hivatkozással$$,
		'ui', '🎨', 'published', false, false, false,
		TIMESTAMP '2026-07-02 12:00:00', TIMESTAMP '2026-07-02 12:00:00', TIMESTAMP '2026-07-02 12:00:00'
	),
	(
		'0.1.0', 'v0-1-0-changelog-system-and-major-updates',
		'Változásnapló rendszer és nagyobb frissítések',
		'Teljes changelog rendszer, admin értesítések, naplózás és design token alapok.',
		$$## Változásnapló rendszer

- Admin kezelőfelület, Markdown szerkesztő élő előnézettel, publikus lista és idővonal
- JSON API, RSS feed, SEO metaadatok és felhasználónkénti olvasási állapot
- Nyolc színkódolt kategória és automatikus verziójelvények

## Platform fejlesztések

- Strukturált naplózás, kliensoldali hibajelentés, SSE-alapú admin értesítések és dashboard fejlesztések
- Tokenalapú világos és sötét felület, karbantartási mód, PWA és robusztusabb hibakezelés$$,
		'feature', '✨', 'published', false, false, false,
		TIMESTAMP '2026-07-01 12:00:00', TIMESTAMP '2026-07-01 12:00:00', TIMESTAMP '2026-07-01 12:00:00'
	),
	(
		'0.0.1', 'v0-0-1-initial-release',
		'Alap kiadás',
		'Az első Togetherly kiadás párok, randik, emlékek és jelszómentes belépés kezelésével.',
		$$## Alapvető funkciók

- Párok, randik és emlékek kezelése
- Jelszómentes, email-kódos hitelesítés
- Admin felület a párok, felhasználók, randik és emlékek kezeléséhez
- ICS naptárexport, Docker és Node.js telepítési alapok$$,
		'feature', '✨', 'published', false, false, false,
		TIMESTAMP '2026-06-01 12:00:00', TIMESTAMP '2026-06-01 12:00:00', TIMESTAMP '2026-06-01 12:00:00'
	)
ON CONFLICT ("slug") DO NOTHING;
