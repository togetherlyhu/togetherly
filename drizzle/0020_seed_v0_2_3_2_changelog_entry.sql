-- Seed the v0.2.3.2 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.3.2',
	'v0-2-3-2-admin-media-platform',
	'Adminisztrációs, média- és platformfejlesztések',
	'Adminisztrációs keresés és tömeges műveletek, továbbfejlesztett értesítés- és médiafolyamatok, valamint felületi javítások.',
	$$## Adminisztráció és média

- A randi és memória adminfelületeken kereső segíti a párok, létrehozók és rekordok gyors megtalálását
- Az admin fájlkezelőben további tömeges műveletek, elemzések és letöltési lehetőségek érhetők el
- Az összes admin értesítés törlése és valós idejű SSE-frissítése elérhető lett

## Felület és hozzáférhetőség

- A dashboard navigáció és a mobil alsó navigáció összetétele egységesebb lett
- A felületi komponensek hozzáférhetőségi állapotjelzésekkel bővültek
- A changelog, admin, hiba- és galériafelületek kapcsolódó megjelenése finomodott

## Javítások

- A feldolgozott médiafájlok elérési válaszai a fájl típusának megfelelő tartalomtípust használják
- A hibaoldal stabilabb elrendezést kapott
- A felvételi és galériafolyamatok hibakezelése és adminisztrációja javult

## Technikai változások

- A csomag verziója 0.2.3.2-ra frissült
- Az alkalmazás az aktuális verziót a csomag és a telepítési környezet adatai alapján szolgáltatja$$,
	'improvement',
	'✨',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-12-08 22:52:37',
	TIMESTAMP '2026-12-08 22:52:37',
	TIMESTAMP '2026-12-08 22:52:37'
)
ON CONFLICT ("slug") DO NOTHING;
