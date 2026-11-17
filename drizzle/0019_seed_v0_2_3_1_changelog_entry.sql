-- Seed the v0.2.3.1 release into the in-app changelog.
INSERT INTO "changelog_entries" (
	"version", "slug", "title", "short_description", "content", "category", "icon", "status", "featured", "notify_users", "show_popup", "published_at", "created_at", "updated_at"
)
VALUES (
	'0.2.3.1',
	'v0-2-3-1-memory-upload-and-platform',
	'Emlékfeltöltés és platformjavítások',
	'Emlékfotók és videók feltöltésének, rendezésének és nagyított megtekintésének fejlesztése, valamint számos hibajavítás és naplózásfejlesztés.',
	$$## Emlékek és feltöltések

- Az emlék szerkesztése oldalon mostantól ténylegesen feltöltődnek az új fotók és videók
- A feltöltés idejére a Mentés gomb ideiglenesen letiltásra kerül
- A feltöltött elemek újrarendezhetők
- A fotók és videók nagyított nézetben is megtekinthetők
- A videók megfelelően jelennek meg (bélyegkép és lejátszás jelvény)
- A fotótörlés megerősítő ablakot kapott, és azonnal frissül a felület

## Randi részletek

- A randi részletek oldalon a fotók és videók nagyított nézetben nyithatók meg
- A videók bélyegképpel jelennek meg a teljes videó betöltése helyett

## Naplózás

- A fájlletöltési URL generálás naplója mostantól tartalmazza a kért fájl nevét és a generált URL-t
- A részletek a konzol kimenetben is megjelennek

## Technikai változások

- Javítva a beágyazott formok okozta hiba az emlék szerkesztése oldalon
- Javítva a feltöltési folyamatjelző "beragadása" az emlék hozzáadása oldalon
- Az emlék szerkesztése oldalon a fotók és videók egy közös rácsban jelennek meg$$,
	'improvement',
	'✨',
	'published',
	true,
	false,
	false,
	TIMESTAMP '2026-11-17 22:00:00',
	TIMESTAMP '2026-11-17 22:00:00',
	TIMESTAMP '2026-11-17 22:00:00'
)
ON CONFLICT ("slug") DO NOTHING;