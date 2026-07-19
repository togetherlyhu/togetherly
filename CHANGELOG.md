# Togetherly — Változásnapló

> A legújabb frissítések, fejlesztések és javítások összefoglalója.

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

*A Togetherly folyamatosan fejlődik. Kövesd a változásnaplót a legújabb frissítésekért!*
