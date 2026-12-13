# Karácsony mód – teljes megvalósítási terv

## 1. Vezetői összefoglaló és célok

A Karácsony mód az egész Togetherly felületet kiterjesztett (november 15. – január 6.) időszakban, biztonságosan és hozzáférhetően ünnepi élménnyé alakítja. A központi cél, hogy a párkapcsolati funkciók személyesek, privátok és közösen szinkronizáltak legyenek, miközben minden core élmény ingyenes marad. A meglévő Togetherly Plus modell csak a prémium dekorációkat és exportokat bővíti, a meglévő entitlements szolgáltatás használatával.

## 2. Aktuális alkalmazásarchitektúra

- **Keret:** SvelteKit 2, Svelte 5 rune-ok, TypeScript, Tailwind CSS 4 és adapter-node.
- **Backend:** SvelteKit load függvények és `+server.ts` végpontok, szerveroldali hitelesítési localsok.
- **Adatbázis:** PostgreSQL és Drizzle ORM. A migrációkat a `drizzle/meta/_journal.json` és a `drizzle/*.sql` fájlok kezelik.
- **Hitelesítés:** session cookie, `validateSession`, `participant` és `couple` lokális értékek a `hooks.server.ts`-ben.
- **Pármodell:** `couples` és `participants.coupleId`; a szerver minden couple-erőforrásnál ellenőrzi a tagságot.
- **Plus:** `subscriptions`, `coupleEntitlements`, `getCoupleSubscription` és `hasPlusAccess` a `src/lib/server/services/entitlements.ts` fájlban.
- **Admin:** `requirePermission`, admin role- és permission-táblák; a meglévő changelog, analytics, notifications és settings felületeken kerül bővítésre.
- **Értesítések:** admin naplózási és SSE infrastruktúra, valamint alkalmazásbeli notification minták.
- **Média:** R2 és `files` tábla; ugyanaz a feltöltési és párszintű hozzáférési modell használható karácsonyi fotómemóriákhoz.
- **PWA:** Node adapter, mobil alsó/top navigáció, service worker vagy cache konfiguráció a telepítésként használt buildben.
- **Lokalizáció:** a termék jelenleg `hu` tartalmakat használ hardcoded magyar szövegekkel; a Karácsony mód tartalmai admin-táblákból kerülnek betöltésre.
- **Tesztelés:** Bun-szkriptek, `svelte-check`, Vite build, ESLint/Prettier és a `tests/` Vitest-alapú unit tesztek.

## 3. Karácsony mód architektúra

### Kliens

- `christmas.svelte.ts` store: automatikus szezon, manuális felülírás, per-user beállítások és az első belépés állapota.
- `ChristmasEffects.svelte`: csökkentett mozgást és eszközteljesítményt figyelő hó, fények és dekorációk.
- `ChristmasIntro.svelte`: egyszeri, átugorható magyar üdvözlőfilm.
- `christmas/` komponenskönyvtár Advent, ajándék, visszaszámláló, kívánságlista, kihívás, hógömb, levél, fa és élménykomponensekkel.
- A meglévő root layout integrálja az effektet és a beállítások szerverbetöltését; nincs külön karácsony-hub vagy kötelező navigáció.

### Szerver

- `/api/christmas/state` és `/api/christmas/preferences`
- Advent: `/api/christmas/advent`, `/api/christmas/advent/[day]`
- Ajándék: `/api/christmas/gifts`, `/api/christmas/gifts/[giftId]/open`
- Kívánságlista: `/api/christmas/wishlists`, item-, reservation- és privacy-végpontok
- Kihívások: `/api/christmas/challenges`, `/[challengeId]/participation`
- Hógömb, fenyő és levelek egyedi couple/autorizált végpontjai
- Memóriák a meglévő `memories`, `photos` és `files` képesítéseire épülnek
- Admin: tartalom CRUD, ütemezés és aggregált analytics; privát tartalmakat nem tartalmazó listák

## 4. Adatbázisentitások, kapcsolatok és migráció

A `0021_add_christmas_mode.sql` migráció bővíti a séma:

- `christmas_preferences`: résztvevő, JSON beállítások, manuális mód, hang és intro állapot; unique participant.
- `christmas_advent_progress`: couple, résztvevő és nap; unique couple/day/participant.
- `christmas_gifts`: couple, feladó, címzett, típus, üzenet, felnyitás állapot és timestamp. A privát üzenet titkosított vagy szerveren védett mezőként tárolódik.
- `christmas_wishlist`, `christmas_wishlist_item`, `christmas_wishlist_reservation`: owner, couple, visibility, priority, vásárlói participants referencia csak az owner számára látható helyen.
- `christmas_challenges`, `christmas_challenge_participants`: napi tartalom, dátum, kategória, couple és participant progress; egyedi couple/challenge/participant kulcs.
- `christmas_letters`: feladó, címzett, üzenet, scheduledAt, deliveredAt, couple; scheduled tartalom csak címzettnek és szervernek látható.
- `christmas_trees`, `christmas_tree_decorations`, `christmas_memories`, `christmas_achievements`, `christmas_participant_achievements`, `christmas_surprises`.
- `christmas_content`: típus, locale, cím, tartalom, kezdő- és lejárati dátum, status.
- `christmas_analytics_events`: aggregálható event, couple user-id nélkül vagy hashed privacy mezőkkel.
- Indexek participant/couple/delivery/date/status/published mezőkre.
- Minden mezőnek szerveroldali validációt és cascade vagy archival politikát kell követnie.

## 5. Backend, API-k, jogosultság és validáció

Minden végpont ellenőrzi a sessiont és a couple tagságot. Privát gift, letter és reservation outputot kizárólag a címzett vagy tulajdonos kérhet le. Nincs a coupleId alapján csak címzettel történő oldaltörő frontend-only hitelesítés. Inputok méret és enum validációt kapnak; dátumok szerveren, Budapest timezone szerint kerülnek normalizálásra.

## 6. Frontend integráció

A Christmas Mode külön, tabos dashboardélményként jelenik meg: szezonális hero és adventi haladás, áttekintő kártyák, valamint Advent, ajándékok, kihívások, kívánságlista, levelek és emlékek nézetek. A navigáció a dashboard konténerén belül marad, mobilon vízszintesen görgethető. A galéria az alkalmazás meglévő közös galériájára épül; a Christmas nézet nem hoz létre párhuzamos feltöltési vagy tárolási rendszert.

## 7. Időzítés

Automatikus season window november 15–január 6. November 15–30 átmenet, advent December 1–24, január 6 fade-out. A szerver oldja az aktív szezonállapotot dátum és évente napra bontott események alapján. A manuális beállítások külön priority szabályt kapnak: auto/enable/disable. Minden kliensdátum UTC időpontra mapelt szerverdátummal egészül ki.

## 8. Interaktív specifikációk

- **Advent:** 24 nap, catch-up, partnerenkénti teljesítés, szerverdate unlock, Hungarian admin tartalom.
- **Ajándék:** envelopes, típusok, custom üzenet, feltörés, olvasott timestamp, címzett-only payload.
- **Countdown:** alapértelmezetten rejtett, következő Advent/Christmas Eve/Christmas/New Year cél.
- **Wishlist:** személyes vagy shared, secret reservation, részarányos partner visibility.
- **Challenges:** kategória, one-per-day, two participant progress, history és achievement.
- **Hógömb:** símább animáció, felületi vib/accessible interaction, user click state.
- **Letters:** scheduled, delivered flag, partner-only content, scheduled privacy.
- **Fa:** shared JSON decoration state, photo és ornament fájlrögzítés, realtime/poll sync.
- **Memories:** meglévő memory táblák és files, Christmas évszűrő, export.
- **Achievements:** szerver-derived progress és hidden achievement logs.
- **Surprises:** date/hash seeded random event, token-based reveal, no private payload until reveal.

## 9. Privacy és szinkronizálás

Az erőforrásokat `individual`, `private` vagy `shared` modellben kezeljük. A private payloadok nem szerepelnek listázásokban vagy SSE eventben. A shared state coupleId és participant membership szerint szűrt; minden mutation szerveroldali ownership ellenőrzést kap.

## 10. Plus entitlements

A core táblák és API-k coreként elérhetők. A `canAccessFeature` / `hasPlusAccess` Plus-extra featureshez használható. Premium dekorációk az adatbázisban `plusOnly`, szerveroldalon ellenőrzött asset és theme törés nélkül. Mindkét partner használhatja a couple entitlements állapotát.

## 11. Admin bővítések

Az admin layout oldalsávja Kapcsolódó Karácsony tartalom linket kaphat. Az új admin oldalak CRUD-ra használják a `requirePermission('content.manage')` szabályt. Analytics csak számlált aggregált adatokat ad vissza. Scheduled tartalom és preview a szerveren fut, nincs privát preview auth nélkül.

## 12. Lokalizáció

Karácsony mód kizárólag magyar tartalmat jelenít. Az üzenetek `christmas_content` sorokban tárolódnak, a locale `hu-HU`. A relatív célzott partner neve szerveroldali personalize adapterből kerül a kimenetre.

## 13. Értesítések

A meglévő admin in-app toast/SSE és push-notification rendszer terjesztését használjuk. Napi challenge/advent/gift/letter/adventure user notification recordokból, quiet hours és per-feature preference alapján. Scheduled job helyett a request/session delivery endpoint ellenőrizte eseményekkel és persisted notification state-tel.

## 14. Hang, animáció és vizuális effekt

Az audio csak felhasználói interaction után indul; két külön hangerő kontroll. Minden asset eredeti vagy jogilag tiszta. Hó canvas vagy DOM részecske; nézetben maximum 20-60 részecske mobile, 100 desktop. `prefers-reduced-motion` mindent kikapcsol vagy statikus képre vált.

## 15. Accessibility, teljesítmény

Billentyűz, screen reader, látható fókusz, `aria-live`, Dialog fókusztrap, statikus dekorációs fallback és WCAG kontraszt. Nincs animation-only státusz vagy tartalom. Lazy-load `/christmas` assets és heavy media. Cleanup onDestroy.

## 16. PWA és mobil

A root layout CSS és effect minden nézetben működik. Nincs fixed overlay pointer blocking. A canvas `pointer-events: none`, `aria-hidden`. Touch és PWA interakciók standard 44px célméretet kapnak.

## 17. Biztonság

Szerveroldali owner/couple ellenőrzés, scheduled privacy, rate limiting, zod-típusú vagy explicit validáció, escaping, nincs raw partner tartalom HTML-ként, content moderation. Private reservation/gift/letter payloadok API listázásból kizárva.

## 18. Automatikus tesztelés

- szezonhatárok és timezone
- preference defaults és manual override
- couple membership
- gift/letter/wishlist privacy
- advent unlock és catch-up
- challenge részvétel
- entitlements
- scheduled letter delivery
- admin permission
- frontend store, settings, reduced motion és mobile layout
- két partner account e2e

## 19. Manuális QA

Desktop, mobile, PWA, free/Plus, két partner account, Advent dátumok, Jan 6 fade, hang, quiet hours, push engedély, dark/light, screen reader, billentyű, 320px–ultrawide, offline stb.

## 20. Implementációs fázisok

1. Sebesség és beállítási alapok, szezontáblák és root layout.
2. Advent és ajándék.
3. Wishlist, challenge, letter.
4. Fa, memória, achievement és surprises.
5. Admin UI és analytics.
6. hang, audio, push, PWA és test.

## 21. Kockázatok és mitigáció

- **Privacy:** szerveroldali membership és scoped query.
- **Date bug:** szerverdátum, explicit timezone és boundary tesztek.
- **Animation:** mobile adaptation és reduced motion.
- **Migrations:** additive, indexed, NOT NULL backfill nélkül vagy default fallback.
- **Audio:** interaction gated és opt-in.
- **Ad hoc content:** admin táblák és graceful fallback.

## 22. Rollout

Feature flag az app settingsben; Christmas kezdete schedule automatikus. Additive migráció; disabled esetben nincs payload vagy decoration. A régi felület teljesen visszaállítható manual disable és season end után. Csak külön későbbi release verzióban kerül ki, a v0.2.3.2-t nem módosítja.

## 23. Elfogadási kritériumok

- A szezon november 15–január 6 között szerveren és kliensen konzisztens.
- Manuális override, beállítások és egyszeri intro persistál.
- Advent, ajándék, wishlist, challenge, letter, fa, memória, achievement és surprises működőképes.
- Privát erőforrások másik partner API-manipulációval sem olvashatók.
- Plus extras szerveroldali entitlementtel védettek, a core minden free usernek elérhető.
- Admin permissions és scheduled Hungarian content működik.
- Reduced motion, mobil layout és keyboard controls megfelelőek.

## Megvalósítási állapot

A Christmas Mode tartalmazza a szezonális store-t és root effektet, az első belépési élményt, a per-user beállításokat, a magyar Advent-tartalmat és annak résztvevőnkénti haladását, továbbá az ajándék, kívánságlista, kihívás, levél, közös fa, achievement és meglepetés API-kat. A dashboard külön tabos élményt mutat ezekhez; a wishlist saját elemei szerkeszthetők és törölhetők, a Plus ajándékdíszítést pedig a meglévő szerveroldali entitlement ellenőrzi. Az emlékek nézet a meglévő galériára hivatkozik, nem nyújt külön Christmas-feltöltési folyamatot. Az admin tartalomoldal a meglévő permission rendszerhez integrálva érhető el. A további, jelenleg hiányzó funkciókhoz (például Christmas-specifikus fotófeltöltés, megosztott realtime frissítés és a teljes wishlist-metaadatok szerkesztése) külön fejlesztés szükséges.
