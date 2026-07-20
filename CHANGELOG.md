# Togetherly — Változásnapló

> A legújabb frissítések, fejlesztések és javítások összefoglalója.

---

## v0.1.2 — Kódminőség és lint javítások

**Dátum:** 2026. július

### 🔧 Technikai változások

#### ESLint hibák javítása (121 hiba)

- Eltávolított, nem használt importok (`redirect`, `fail`, `eq`, lucide ikonok) törlése 20+ fájlból
- Nem használt változók és prop-ok eltávolítása a komponensekből
- `{#each}` blokkokhoz egyedi kulcsok hozzáadása a Svelte 5 követelmények szerint
- Üres `catch` blokkokba `// Ignore` megjegyzés a no-empty szabály teljesítéséhez
- `no-explicit-any` javítások az admin service-ben (típusos `Record<string, unknown>` használata)
- `prefer-const` javítás a dispatcher-ben
- `SvelteSet` használata a natív `Set` helyett a reaktivitás biztosításához
- `$state()` és `$derived()` helyes használata a Svelte 5 runes szabályok szerint
- `@typescript-eslint/no-unused-expressions` javítás az admin layout-ban
- `svelte/no-at-html-tags` megkerülése megjegyzéssel a MarkdownRenderer-ben

#### svelte-check figyelmeztetések javítása (29 figyelmeztetés)

- `state_referenced_locally` figyelmeztetések elnyomása a form state változóknál
- `non_reactive_update` javítás az auth verify oldalon (`$state()` hozzáadása)
- CSS kompatibilitás: `line-clamp` standard tulajdonság hozzáadása a vendor prefixek mellé
- A11y javítás: label-ek összekapcsolása a vezérlőkkel (`for` attribútum)
- `Property 'form' does not exist` típushibák javítása 7 fájlban
- `inputEl` lehetséges undefined hiba javítása az auth verify oldalon

#### Prettier formázás

- Prettier futtatása a teljes kódbázison a konzisztens kódstílus biztosításához
- 63 fájl formázása, köztük Svelte komponensek, TypeScript szervizek és API route-ok

---

## v0.1.1 — Eszközinformáció és UI fejlesztések

**Dátum:** 2026. július

### ✨ Új funkciók

#### Eszközinformáció a bejelentkezési emailekben

- Új `deviceInfo` szolgáltatás: IP cím, böngésző, operációs rendszer, város és ország meghatározása
- GeoIP lokáció keresés az `ip-api.com` API-val (2 másodperces időkorlát)
- Felhasználó-agent elemzés: Chrome, Firefox, Safari, Edge, Opera böngészők és Windows, macOS, iOS, Android, Linux rendszerek
- Bejelentkezési kód email tartalmazza az eszköz adatait (IP, böngésző, OS, hely)
- `event.locals.ip` és `event.locals.userAgent` hozzáadva a kérés kontextusához

### 🚀 Fejlesztések

#### Alsó navigáció átalakítása

- Letiltott menüpontok eltávolítva (Emlékek, Ötletek)
- Témaváltó gomb eltávolítva a navigációból
- Új "Frissítések" menüpont hozzáadva a changangelog oldalhoz
- Aktív menüpont jelölés javítva (vastag betűtípus)
- Mobil nézet optimalizálása: nagyobb ikonok, jobb padding

#### Lebegő téma váltó gomb

- Új lebegő téma váltó gomb a jobb felső sarokban
- Elérhető a kezdőoldalon és a teljes alkalmazásban
- Kör alakú design blur háttérrel és árnyékkal
- Hover animáció az akcentus színnel

#### Admin panel

- Kijelentkezés gomb hozzáadva a sidebar láblécbe
- Sidebar lábléc egyszerűsítése

#### Changelog oldal

- "Vissza" link hozzáadva a kezdőoldalhoz
- Kategória szűrők eltávolítva az egyszerűsítés érdekében
- Bejelentkezési állapot alapján dinamikus "Vissza" link szöveg

### 🔧 Technikai változások

- `app.d.ts`: `ip` és `userAgent` tulajdonságok hozzáadva a `RequestEvent` interfészhez
- `hooks.server.ts`: IP és User-Agent mentése `event.locals`-ba
- Auth folyamatok frissítve: `getDeviceInfo()` hívás a hitelesítési emaileknél
- `createSession()` most már fogadja az IP-t és User-Agent-et

---

## v0.1.0 — Változásnapló rendszer és nagyobb frissítések

**Dátum:** 2026. július

### ✨ Új funkciók

#### Változásnapló rendszer

- Teljes körű változásnapló bevezetve: admin kezelőfelület, publikus oldal, JSON API, RSS feed
- **Admin panel:** `/admin/changelog` — bejegyzések listázása, keresés, kategória/szűrő szűrés, csoportos törlés és publikálás
- **Szerkesztő:** Markdown editor élő előnézettel, verzió, kategória, ikon, kiemelt, értesítés és popup beállítások
- **Publikus oldal:** `/changelog` — kategória szűrők, lista és idővonal nézet váltás, lapozás
- **Cikk oldal:** `/changelog/[slug]` — teljes cikk nézet metaadatokkal
- **JSON API:** `GET /api/changelog`, `/api/changelog/latest`, `/api/changelog/[slug]` — lapozható, szűrhető
- **RSS feed:** `/changelog/rss.xml` — automatikusan generált feed a legújabb bejegyzésekből
- **Értesítés rendszer:** Olvasatlan bejegyzések számláló, popup értesítés új kiadásokról, egyedi olvasási állapot felhasználónként
- **SEO:** OpenGraph, Twitter cards, JSON-LD strukturált adatok, canonical URL
- **Animációk:** Kártya fade-in, hover-lift, csökkent mozgás mód támogatás

#### 8 kategória színnel

- Jellemző (rózsaszín), Fejlesztés (zöld), Javítás (piros), Biztonság (narancs), Teljesítmény (smaragd), Felület (lila), Mobil (teal), Infrastruktúra (kék)

#### Verzió jelvény

- Automatikus színezés: stabil (rózsaszín), beta (narancs), alpha (barna), canary (szürke)

### 🚀 Fejlesztések

#### Naplórendszer (Logging)

- Strukturált naplórendszer bevezetése: szintek (INFO, SUCCESS, WARNING, ERROR, CRITICAL, AUDIT), kategóriák, események
- Kliens oldali hibajelentés: `sendBeacon`-al, automatikus újraküldés korlátozással
- Admin panel napló megtekintő: szűrők, részletek, JSON megjelenítő, veremkimenet másolás
- valós idejű napló frissítés SSE-n keresztül

#### Admin értesítések

- Valós idejű admin értesítések SSE-vel
- Olvasatlan számláló a sidebar-ben
- Értesítés kezelő oldal: olvasás, törlés
- Kritikus események böngésző értesítéssel

#### Admin panel fejlesztések

- Sidebar navigáció bővítése: Naplók, Változásnapló, Értesítések
- Értesítés badge a sidebar-ben olvasatlan számmal
- Dashboard statisztikák és gyors hozzáférés

#### Dashboard fejlesztések

- Időalapú köszöntés: "Jó reggelt", "Jó napot", "Jó estét", "Szép álmokat"
- Automatikus frissítés 5 percenként
- Tér nevének szerkesztése közvetlenül a dashboardról

#### Hitelesítés fejlesztések

- Késleltetett résztvevő létrehozás: a résztvevő csak a hitelesítés után jön létre
- Email alapú kód keresés: a meghívott fél email címe alapján is kereshető
- Strukturált napló üzenetek a hitelesítési folyamat minden lépésénél

### 🎨 Megjelenítés

#### Design token migráció

- Minden hardkódolt szín CSS egyedi tulajdonságra cserélve (`--text-primary`, `--surface`, `--border`, stb.)
- Sötét mód támogatás a teljes alkalmazásban
- Konzisztens árnyékrendszer: `--shadow-soft`, `--shadow-card`, `--shadow-glow`
- Egységes szegély sugár: `--radius-md` through `--radius-2xl`

#### Admin panel

- Sidebar és mobil menü újratervezése design tokenekkel
- Hamburger menü animáció
- Overlay a mobil nézethez

### 🔒 Biztonság és megbízhatóság

#### Karbantartási mód

- Karbantartási mód blokkolás: nem admin felhasználók átirányítva a karbantartási oldalra
- Toast értesítés a karbantartási blokkolásról
- Whitelist útvonalak: `/auth`, `/maintenance`, `/api/health`, `/admin`

#### Hibakezelés

- Kliens oldali hibák automatikus jelentése `/api/client-errors` végpontra
- Rate limiting a hibajelentéseknél
- Globális hiba elkapás: `error` és `unhandledrejection` események

### 📱 Egyéb

- **Adatvédelmi irányelvek és Felhasználási feltételek:** oldalak frissítése design tokenekkel
- **PWA:** Web manifest, apple-touch-icon, témaszín meta címke
- **Karbantartási oldal:** Új design tokenekkel
- **Név nélküli bejelentkezés:** Email-es kód — nincs jelszókezelés
- **Automatikus migráció:** Adatbázis séma automatikus alkalmazás indításkor
- **Graceful shutdown:** Adatbázis pool bezárás SIGTERM/SIGINT kezeléssel

---

## Korábbi kiadások

### v0.0.1 — Alap kiadás

- Alapvető funkciók: párok kezelése, randitervező, emlékek
- Email alapú hitelesítés jelszó nélkül
- Admin panel: párok, felhasználók, randik, emlékek kezelése
- ICS naptár export
- Docker és Node.js deployment

---

_A Togetherly folyamatosan fejlődik. Kövesd a változásnaplót a legújabb frissítésekért!_
