-- Seed the v0.2.2 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.2',
	'v0-2-2-stripe-billing-and-platform',
	'Togetherly Plus előfizetések és platformfejlesztések',
	'Teljes Stripe Billing integráció, jogosultságkezelés, admin előfizetés-kezelés és számos UI, feltöltési és galéria fejlesztés.',
	$$## Előfizetések és számlázás

- Teljes Stripe Billing integráció készült a Togetherly Plus havi és éves csomagjaihoz
- Az előfizetés pár szinten kezelődik; a vásárló résztvevő a számlázási tulajdonos
- Stripe Checkout, Customer Portal és biztonságos webhook infrastruktúra készült
- Megújulások, lemondások, sikertelen fizetések és türelmi idő kezelése implementálva
- Központosított jogosultságrendszer (Plus hozzáférés és funkciókorlátok)

## Adminisztráció

- Új admin előfizetés-áttekintő oldal és résztvevő név/email szerkesztés
- Globális Plus engedélyező kapcsoló az admin beállításokban

## Galéria és feltöltések

- Tárhelyhasználati folyamatjelző a galériában
- Feltöltő profilkép megjelenítése minden galéria-elemen
- GIF támogatás és eredeti animáció megőrzése
- Feltöltési sebesség megjelenítése a feltöltési panelen
- Megszakított feltöltések megbízhatóbb kezelése

## Felület és élmény

- Plus jelvény a felső navigációban
- Plus áttekintő kártya a beállításokban
- Betöltési animáció oldalváltáskor
- AI randi generálás figyelmeztetés a Gemini Flash API adatfelhasználásáról

## Technikai változások

- Adatbázis-táblák: stripe_customers, subscriptions, stripe_events, subscription_history, couple_entitlements
- Raktározási korlátok: 500 MB ingyenes, 5 GB Plus; 1 GB fájlonként
- Dev módban automatikus localhost:5173 használata$$,
	'improvement',
	'🚀',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-11-11 21:00:00',
	TIMESTAMP '2026-11-11 21:00:00',
	TIMESTAMP '2026-11-11 21:00:00'
)
ON CONFLICT ("slug") DO NOTHING;