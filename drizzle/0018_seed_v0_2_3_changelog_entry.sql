-- Seed the v0.2.3 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.3',
	'v0-2-3-registration-pause-and-platform',
	'Regisztrációszüneteltetés és platformfejlesztések',
	'Új admin kapcsoló a regisztrációk szüneteltetéséhez, verzióinformáció és frissítésjelzés a láblécben, valamint számos felületi és megbízhatósági fejlesztés.',
	$$## Regisztrációk kezelése

- Új admin kapcsoló a regisztrációk szüneteltetéséhez
- Szüneteltetés esetén csak a meglévő felhasználók tudnak bejelentkezni
- A karbantartási móddal összhangban admin e-mailek továbbra is regisztrálhatnak

## Lábléc és verzióinformáció

- Kompakt verzióinformáció és szerzői jogi sor a kezelőpulton
- A verziószámra kattintva megnyílik az adott kiadás changelogja
- Frissítésjelzés, ha újabb verzió érhető el a hivatalos API-n
- A fő láblécben is megjelenik a verzióinformáció és a frissítésjelzés

## Felhasználói élmény

- Vissza gomb a randi részletek oldal tetején
- Jogi linkek (felhasználási feltételek, adatvédelem) ikonokkal a mobil "Továbbiak" menüben
- Megbízhatóbb toast-üzenetek bejelentkezéskor (elavult értesítések megszüntetése)

## Technikai változások

- Új app beállítás: registrationPaused
- Verzió-összehasonlítás és hivatalos API ellenőrzés a frissítésjelzéshez$$,
	'feature',
	'✨',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-11-17 21:00:00',
	TIMESTAMP '2026-11-17 21:00:00',
	TIMESTAMP '2026-11-17 21:00:00'
)
ON CONFLICT ("slug") DO NOTHING;