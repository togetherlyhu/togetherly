-- Seed the v0.2.1 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.1',
	'v0-2-1-interface-admin-and-reliability',
	'Felületfrissítés, adminisztráció és megbízhatóság',
	'Megújult felületek, új bannerképszerkesztő, kibővített admin fájlkezelés és részletesebb rendszerellenőrzés.',
	$$## Nyilvános oldalak és navigáció

- Megújult a kezdőoldal, a navigáció és a lábléc, reszponzív elrendezéssel, témaváltóval és Self-hosted, illetve Plus csomagárakkal
- A Plus csomag havi és éves árának megjelenítését új konfiguráció kezeli; fizetési folyamat még nem készült
- Új, egységesített navigációs és kijelentkezési elemek, valamint Lora betűkészlet-változatok készültek

## Tervező és dashboard

- A tervező naptár- és időválasztója, navigációs gombjai és folyamatjelzője továbbfejlődött
- Új képkivágó szerkesztő segíti a bannerképek forgatását, nagyítását és pozicionálását feltöltés előtt
- Megújult a dashboard és a beállítások; a banner eltávolítható a fájl megőrzése mellett
- A kijelentkezés előtt megerősítés jelenik meg

## Adminisztráció és rendszerkezelés

- Kibővült az admin fájlkezelő előnézettel, bélyegképekkel, tömeges műveletekkel és R2–adatbázis egyeztetéssel
- Új R2 karbantartó műveletek kezelik a fájlokat és az öt percnél régebbi multipart feltöltéseket
- Részletesebb rendszerállapot oldal és email-, R2- és PostgreSQL-kapcsolat tesztek készültek
- Új verzió-végpont és bővített health check teszi elérhetővé az alkalmazás állapot- és verzióinformációit
- Az admin értesítések, naplózás és dashboard frissült; az értesítéstörlés valós idejű SSE-frissítést is küld

## Megbízhatóság és technikai változások

- Az R2 takarítás lapozva kezeli a multipart feltöltéseket, és egyeztetheti a lezárt adatbázisrekordokat a tárhellyel
- A végleges fájltörlés hiba esetén megőrzi az adatbázisrekordot
- Frissült az email-stílus, a feltöltési és takarítási szolgáltatások, valamint a kapcsolódó admin API-k$$,
	'improvement',
	'🚀',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-11-11 14:37:29',
	TIMESTAMP '2026-11-11 14:37:29',
	TIMESTAMP '2026-11-11 14:37:29'
)
ON CONFLICT ("slug") DO NOTHING;
