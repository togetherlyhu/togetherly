<p align="center">
  <img src="static/togetherly_transparent.png" alt="Togetherly" width="200" />
</p>

# Togetherly

> Közös tér a randik tervezéséhez és az emlékek megőrzéséhez.

**Togetherly** egy privát randitervező és emlékmegőrző alkalmazás párok számára. Minden pár létrehozhat egy zárt teret email-es bejelentkezéssel, közösen tervezhet randikat, és elmentheti a legszebb pillanatokat.

**Domain:** [togetherly.hu](https://togetherly.hu)  
**Nyelv:** Magyar felület, semleges romantikus hangvétel

---

## Tartalom

- [Jellemzők](#jellemzők)
- [Felhasználóknak — Hogyan működik?](#felhasználóknak--hogyan-működik)
- [Fejlesztőknek](#fejlesztőknek)
  - [Technológiai stack](#technológiai-stack)
  - [Előfeltételek](#előfeltételek)
  - [Gyors beállítás](#gyors-beállítás)
  - [Környezeti változók](#környezeti-változók)
  - [Elérhető parancsok](#elérhető-parancsok)
  - [Projekt struktúra](#projekt-struktúra)
  - [Adatbázis séma](#adatbázis-séma)
  - [Útvonalak](#útvonalak)
  - [Auth folyamat](#auth-folyamat)
  - [Adatbázis migráció](#adatbázis-migráció)
  - [Architektúrai döntések](#architektúrai-döntések)
  - [Docker](#docker)
  - [Admin felület](#admin-felület)
  - [Naplózás](#naplózás)
- [Licenc](#licenc)

---

## Jellemzők

- **Privát közös tér** — Minden pár a saját zárt felületét kapja. Csak a két partner fér hozzá az adatokhoz.
- **Randitervező** — 12 lépéses varázsló, amivel részletesen megtervezhetitek a randikat (típus, hangulat, keret, időpont, étel, öltözék, stb.).
- **Emlékek** — A randi után értékeléseket, jegyzeteket és kedves pillanatokat menthettek el.
- **Jelszó nélküli bejelentkezés** — Nincs jelszókezelés. Emailben kapsz egy 6 jegyű kódot, ennyi.
- **Naptár integráció** — ICS fájl letöltés (Apple Calendar) és Google Calendar link minden randitervezésnél.
- **Admin felület** — Couples, participants, dates, memories kezelése adminisztrátorként.
- **Karbantartási mód** — Aktiválható karbantartási üzemmód az admin panelről.
- **ICS naptár export** — Automatikus .ics fájl generálás a tervezett randikhoz.

---

## Felhasználóknak — Hogyan működik?

### 1. Hozzátok létre a közös tereteket

Regisztráljatok az email címetekkel. Adjátok meg a neveteket és a partnered email címét — ezzel létrehoztok egy privát közös teret.

### 2. Hívjátok meg egymást

A partnered kap egy meghívó emailt. Kattintson a "Csatlakozom" gombra, adja meg az email címét, és már be is jelentkezhet.

### 3. Tervezzetek és őrizzétek meg az emlékeket

Használjátok a 12 lépéses randitervezőt, hogy közösen megálmodjatok egy tökéletes randit. A randi után mentse el mindenki a kedvenc pillanatait és értékeléseit.

---

## Fejlesztőknek

### Technológiai stack

| Réteg     | Technológia                                                                   |
| --------- | ----------------------------------------------------------------------------- |
| Framework | [SvelteKit 2](https://kit.svelte.dev), [Svelte 5](https://svelte.dev) (runes) |
| Styling   | [Tailwind CSS v4](https://tailwindcss.com)                                    |
| Adatbázis | [PostgreSQL 16](https://www.postgresql.org)                                   |
| ORM       | [Drizzle ORM](https://orm.drizzle.team) (postgresql dialect)                  |
| DB Driver | [pg](https://node-postgres.com) (node-postgres)                               |
| Auth      | Passwordless email verification codes (SHA-256, 6 számjegy, 10 perc)          |
| Email     | [Nodemailer](https://nodemailer.com) (SMTP)                                   |
| Runtime   | [Bun](https://bun.sh)                                                         |
| Session   | httpOnly secure cookie (`togetherly_session`), 30 nap                         |
| Naptár    | [ical-generator](https://github.com/nicgirault/ical-generator)                |
| Animáció  | [motion](https://motion.dev) (Svelte)                                         |
| UI ikonok | [lucide-svelte](https://lucide.dev)                                           |
| Linter    | ESLint + Prettier                                                             |
| Container | Docker multi-stage build (oven/bun)                                           |

### Előfeltételek

- [Bun](https://bun.sh) 1.x
- [PostgreSQL](https://www.postgresql.org) 16 (vagy Docker)
- SMTP szerver (pl. Mailgun, SendGrid, Gmail, vagy helyi)
- (Opcionális) [Docker](https://docker.com) + Docker Compose

### Gyors beállítás

```bash
# 1. Klónozd le a repót
git clone <repo-url> && cd togetherly

# 2. Másold ki a környezeti változókat
cp .env.example .env

# 3. Telepítsd a függőségeket
bun install

# 4. Indítsd el a PostgreSQL-t (ha nincs Docker)
# Vagy használd a docker-compose-t:
docker compose up -d db

# 5. A push az adatbázis séma
bun run db:push

# 6. Indítsd el a fejlesztői szervert
bun dev
```

A szerver elindul a `http://localhost:5173` címen.

### Környezeti változók

Az összes környezeti változót a `.env.example` fájlban találod. Másold ki `.env` néven.

| Változó                 | Kötelező | Alapértelmezett | Leírás                                                                             |
| ----------------------- | -------- | --------------- | ---------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Igen     | —               | PostgreSQL kapcsolati string. Formátum: `postgresql://user:pass@host:5432/dbname`  |
| `SMTP_HOST`             | Igen     | —               | SMTP szerver címe (pl. `smtp.gmail.com`)                                           |
| `SMTP_PORT`             | Nem      | `587`           | SMTP port                                                                          |
| `SMTP_SECURE`           | Nem      | `false`         | `true` a 465-ös porthoz (implicit TLS), `false` a STARTTLS-hez                     |
| `SMTP_USER`             | Nem      | —               | SMTP felhasználónév                                                                |
| `SMTP_PASS`             | Nem      | —               | SMTP jelszó                                                                        |
| `SMTP_FROM_NAME`        | Nem      | `Togetherly`    | Küldő neve                                                                         |
| `SMTP_FROM_EMAIL`       | Igen     | —               | Küldő email címe (pl. `no-reply@togetherly.hu`)                                    |
| `APP_BASE_URL`          | Igen     | —               | Alap URL (pl. `http://localhost:5173` vagy `https://togetherly.hu`)                |
| `LOG_FORMAT`            | Nem      | `text`          | `text` (ember által olvasható) vagy `json` (strukturált log aggregátorokhoz)       |
| `MAX_MEMORIES_PER_DATE` | Nem      | `0`             | Max emlékek randinként. `0` = korlátlan                                            |
| `ADMIN_EMAIL`           | Nem      | —               | Admin email cím. Ha be van állítva, ez a felhasználó automatikusan admin jogot kap |

### Elérhető parancsok

| Parancs               | Leírás                                         |
| --------------------- | ---------------------------------------------- |
| `bun dev`             | Fejlesztői szerver indítása (hot reload)       |
| `bun run build`       | Production build készítése                     |
| `bun run preview`     | A production build előnézete                   |
| `bun run check`       | TypeScript ellenőrzés (`svelte-check`)         |
| `bun run check:watch` | TypeScript ellenőrzés figyelő módban           |
| `bun run lint`        | Prettier + ESLint ellenőrzés                   |
| `bun run format`      | Kód formázása Prettier-rel                     |
| `bun run db:push`     | Séma push az adatbázisba (fejlesztéshez)       |
| `bun run db:generate` | SQL migráció generálása                        |
| `bun run db:migrate`  | Migrációk futtatása                            |
| `bun run db:studio`   | Drizzle Studio megnyitása (adatbázis böngésző) |

### Projekt struktúra

```
togetherly/
├── docker-compose.yml          # PostgreSQL + app services
├── Dockerfile                  # Multi-stage Bun build
├── drizzle.config.ts           # Drizzle Kit konfiguráció
├── drizzle/                    # SQL migráció fájlok
│   ├── meta/                   # Migrációs napló
│   └── *.sql                   # Egyes migrációk
├── package.json
├── bun.lock
├── .env.example                # Környezeti változó sablon
├── tsconfig.json
├── vite.config.ts
├── eslint.config.js
├── prettier.config.js
└── src/
    ├── app.css                 # Globális stílusok (Tailwind)
    ├── app.d.ts                # App.Locals típusdefiníciók
    ├── app.html                # HTML shell
    ├── hooks.server.ts         # Session validálás every request
    └── lib/
        ├── assets/             # Statikus erőforrások (favicon)
        ├── components/
        │   ├── animations/     # AnimatedBackground, FloatingHeart, Confetti
        │   ├── layout/         # Hero, Footer
        │   ├── navigation/     # BottomNav
        │   ├── planner/        # QuestionCard, CalendarPicker, TimePicker, ReviewCard, SummaryCard
        │   └── ui/             # AnimatedCard, AnimatedButton, Chip, Slider, Toast, Dialog, stb.
        ├── config/
        │   ├── dateStatus.ts   # Randi állapotok konfigurációja
        │   └── toasts.ts       # Toast üzenet sablonok
        ├── data/
        │   └── questions.ts    # Randitervező kérdések és opciók
        ├── motion/
        │   ├── easings.ts      # Animáció gyorsítások
        │   └── transitions.ts  # Átmenetek
        ├── server/
        │   ├── config/
        │   │   ├── env.ts      # Központosított környezeti konfiguráció
        │   │   └── settings.ts # App beállítások (DB + cache)
        │   ├── db/
        │   │   ├── index.ts    # PostgreSQL connection pool
        │   │   ├── migrate.ts  # Auto-migrate induláskor
        │   │   └── schema.ts   # Teljes Drizzle séma (10 tábla)
        │   └── services/
        │       ├── admin.ts    # Admin CRUD, cascade delete
        │       ├── auth.ts     # Auth: kódok, sessionök, hashelés
        │       ├── calendar.ts # ICS generálás, Google Calendar URL
        │       ├── email.ts    # Email sablonok (verification, invitation, date plan)
        │       ├── logging/
        │       │   └── logger.ts  # Szintezett naplózás (text/json)
        │       ├── rateLimit.ts   # In-memory rate limiter
        │       └── suggestions/   # Randi javaslat motor
        │           ├── index.ts
        │           ├── ruleBasedProvider.ts
        │           └── types.ts
        ├── stores/
        │   ├── motionPreference.svelte.ts  # Reduced motion preference
        │   ├── planner.svelte.ts           # Varázsló állapotgép (runes)
        │   └── toast.svelte.ts             # Toast állapot
        ├── styles/
        │   ├── base.css
        │   ├── fonts.css
        │   └── theme.css
        ├── types/
        │   ├── datePlan.ts     # DatePlanInput típus és enumok
        │   └── wizard.ts       # Varázsló típusok
        └── utils/
            ├── cn.ts           # ClassName segédfüggvény
            ├── currency.ts     # Pénznem formázás
            ├── date.ts         # Dátum segédfüggvények
            ├── swipe.ts        # Swipe gesture
            ├── toast.ts        # Toast segédfüggvények
            └── validation.ts   # Validáció
    └── routes/
        ├── +layout.svelte         # Root layout (loading indicator, OG tags)
        ├── +layout.server.ts      # Root layout server
        ├── +page.svelte           # Landing page
        ├── +page.server.ts        # Redirect logged-in users
        ├── +error.svelte          # Context-aware error page
        ├── admin/                 # Admin felület
        │   ├── +page.svelte       # Admin dashboard
        │   ├── couples/           # Párok kezelése
        │   ├── dates/             # Randik kezelése
        │   ├── memories/          # Emlékek kezelése
        │   ├── participants/      # Résztvevők kezelése
        │   └── settings/          # App beállítások
        ├── auth/                  # Bejelentkezés
        │   ├── +page.svelte       # Email megadása
        │   ├── verify/            # 6 számjegyű kód megadása
        │   ├── choose/            # Partner kiválasztása
        │   └── logout/            # Kijelentkezés
        ├── create/                # Pár létrehozása (3 lépéses varázsló)
        ├── dashboard/             # Kezelőpult
        │   ├── calendar/          # Naptár nézet
        │   └── dates/             # Randi részletek
        │       └── [dateId]/
        │           ├── edit/      # Randi szerkesztése
        │           └── memory/    # Emlék hozzáadása
        ├── date/[dateId]/         # Nyilvános randi megtekintése
        ├── plan/                  # Randitervező varázsló (12 lépés)
        │   └── success/           # Sikeres tervezés utáni oldal
        ├── api/
        │   ├── health/            # Health check endpoint
        │   └── calendar/          # ICS fájl letöltés
        ├── privacy/               # Adatvédelmi nyilatkozat
        └── terms/                 # Felhasználási feltételek
```

### Adatbázis séma

Az adatbázisban 10 tábla található. A teljes séma definíció: `src/lib/server/db/schema.ts`

#### `couples`

A központi entitás. Minden pár egyedi nevet és JSON beállításokat tartalmaz.

| Oszlop         | Típus     | Megjegyzés                                       |
| -------------- | --------- | ------------------------------------------------ |
| `id`           | uuid PK   | Automatikusan generált                           |
| `name`         | text      | Pár neve (pl. "Anna + Bence")                    |
| `display_name` | text      | Megjelenítendő név                               |
| `settings`     | jsonb     | Jövőbeli beállítások (értesítések, locale, stb.) |
| `created_at`   | timestamp | Létrehozás időpontja                             |
| `updated_at`   | timestamp | Utolsó módosítás                                 |

#### `participants`

Minden személy egy párban. A `couple_id` összekapcsolja a párral. A `role` lehet `"owner"`, `"partner"` vagy `"admin"`.

| Oszlop        | Típus             | Megjegyzés                              |
| ------------- | ----------------- | --------------------------------------- |
| `id`          | uuid PK           |                                         |
| `couple_id`   | uuid FK → couples | Nullable, amíg a pár létre nem jön      |
| `name`        | text              |                                         |
| `email`       | text              | Egyedi pár kontextusban                 |
| `role`        | text              | `"owner"`, `"partner"` vagy `"admin"`   |
| `verified_at` | timestamp         | Beállítva, ha az email kód érvényesítve |
| `created_at`  | timestamp         |                                         |

#### `verification_codes`

6 jegyű kódok, SHA-256 hashelve, 10 perces lejárattal.

| Oszlop           | Típus                  | Megjegyzés                |
| ---------------- | ---------------------- | ------------------------- |
| `id`             | uuid PK                |                           |
| `participant_id` | uuid FK → participants |                           |
| `code_hash`      | text                   | SHA-256 hash              |
| `expires_at`     | timestamp              | Létrehozás + 10 perc      |
| `used_at`        | timestamp              | Beállítva sikeresség után |
| `created_at`     | timestamp              |                           |

#### `sessions`

32 véletlenszerű byte token, SHA-256 hashelve.

| Oszlop           | Típus                  | Megjegyzés   |
| ---------------- | ---------------------- | ------------ |
| `id`             | uuid PK                |              |
| `participant_id` | uuid FK → participants |              |
| `token_hash`     | text                   | SHA-256 hash |
| `expires_at`     | timestamp              | 30 nap       |
| `ip_address`     | text                   | Opcionális   |
| `user_agent`     | text                   | Opcionális   |
| `created_at`     | timestamp              |              |

#### `dates`

A randitervezés központi entitása. Párhoz és létrehozó participant-hoz kapcsolódik.

| Oszlop                 | Típus                  | Megjegyzés                                          |
| ---------------------- | ---------------------- | --------------------------------------------------- |
| `id`                   | uuid PK                |                                                     |
| `couple_id`            | uuid FK → couples      |                                                     |
| `created_by`           | uuid FK → participants |                                                     |
| `title`                | text                   | Automatikusan generált a randi típusából            |
| `description`          | text                   |                                                     |
| `status`               | text                   | `"idea"`, `"planned"`, `"completed"`, `"cancelled"` |
| `date_type`            | text                   | Randi típus (enum érték)                            |
| `date_type_custom`     | text                   | Egyedi típus címke                                  |
| `mood`                 | text                   | Hangulat (enum érték)                               |
| `budget`               | integer                | Keret (fillérben vagy megjelenítési érték)          |
| `budget_currency`      | text                   | Pénznem alapértelmezés: `EUR`                       |
| `preferred_date`       | text                   | ISO dátum string                                    |
| `preferred_time_slot`  | text                   | `"morning"`, `"afternoon"`, `"evening"`, `"night"`  |
| `preferred_time_exact` | text                   | Opcionális 24h "HH:mm"                              |
| `indoor_outdoor`       | text                   | `"indoor"` vagy `"outdoor"`                         |
| `food`                 | text                   | Étel preferencia (enum érték)                       |
| `food_custom`          | text                   |                                                     |
| `weather`              | text                   | Időjárás preferencia (enum érték)                   |
| `travel_distance`      | text                   | `"15"`, `"30"`, `"60"`, `"unlimited"`               |
| `dress_code`           | text                   | Öltözék (enum érték)                                |
| `surprise_level`       | integer                | 0–100                                               |
| `notes`                | text                   | Szabad szöveges megjegyzés                          |
| `ics_content`          | text                   | Generált ICS naptár adat                            |
| `created_at`           | timestamp              |                                                     |
| `updated_at`           | timestamp              |                                                     |

#### `date_responses`

Minden résztvevő válaszolhat egy megtervezett randira.

| Oszlop           | Típus                  | Megjegyzés                    |
| ---------------- | ---------------------- | ----------------------------- |
| `id`             | uuid PK                |                               |
| `date_id`        | uuid FK → dates        |                               |
| `participant_id` | uuid FK → participants |                               |
| `answers`        | jsonb                  | Válaszok a tervező kérdéseire |
| `notes`          | text                   |                               |
| `created_at`     | timestamp              |                               |

#### `memories`

Randi utáni visszaemlékezések.

| Oszlop            | Típus           | Megjegyzés               |
| ----------------- | --------------- | ------------------------ |
| `id`              | uuid PK         |                          |
| `date_id`         | uuid FK → dates |                          |
| `rating`          | integer         | Opcionális 1–5 vagy 1–10 |
| `notes`           | text            |                          |
| `favorite_moment` | text            | Kedvenc pillanat         |
| `created_at`      | timestamp       |                          |

#### `photos`

Emlékekhez csatolt fényképek.

| Oszlop        | Típus              | Megjegyzés        |
| ------------- | ------------------ | ----------------- |
| `id`          | uuid PK            |                   |
| `memory_id`   | uuid FK → memories |                   |
| `storage_url` | text               | Kép URL-je        |
| `alt`         | text               | Alternatív szöveg |
| `uploaded_at` | timestamp          |                   |

#### `couple_preferences`

Minden résztvevő preferenciái, a pár létrehozása során mentve.

| Oszlop                 | Típus                  | Megjegyzés                                   |
| ---------------------- | ---------------------- | -------------------------------------------- |
| `id`                   | uuid PK                |                                              |
| `couple_id`            | uuid FK → couples      |                                              |
| `participant_id`       | uuid FK → participants |                                              |
| `favorite_date_types`  | jsonb                  | Stringek tömbje                              |
| `interests`            | jsonb                  | Stringek tömbje                              |
| `budget_preference`    | text                   | `"spendo"`, `"balanced"`, `"save"`, `"free"` |
| `preferred_activities` | jsonb                  | Stringek tömbje                              |
| `dislikes`             | jsonb                  | Stringek tömbje                              |
| `created_at`           | timestamp              |                                              |
| `updated_at`           | timestamp              |                                              |

#### `app_settings`

Alkalmazás szintű beállítások (key-value).

| Oszlop       | Típus     | Megjegyzés |
| ------------ | --------- | ---------- |
| `key`        | text PK   |            |
| `value`      | text      |            |
| `updated_at` | timestamp |            |

### Útvonalak

| Útvonal                            | Auth  | Couple | Admin | Leírás                                                                             |
| ---------------------------------- | ----- | ------ | ----- | ---------------------------------------------------------------------------------- |
| `/`                                | —     | —      | —     | Bemutatkozó oldal CTA-val a `/create`-re. Bejelentkezett felhasználók átirányítva. |
| `/auth`                            | —     | —      | —     | Email megadása → kód küldés                                                        |
| `/auth/verify`                     | —     | —      | —     | 6 számjegyű kód megadása → session létrehozás → átirányítás                        |
| `/auth/choose`                     | —     | —      | —     | Partner kiválasztása (ha több párban van)                                          |
| `/auth/logout`                     | Bárki | —      | —     | Session megsemmisítés → átirányítás a `/`-re                                       |
| `/create`                          | Igen  | Nem    | —     | 3 lépéses varázsló: adataid, partnered adatai, preferenciák                        |
| `/dashboard`                       | Igen  | Igen   | —     | Kezelőpult: randik listája, gyors műveletek                                        |
| `/dashboard/calendar`              | Igen  | Igen   | —     | Naptár nézet                                                                       |
| `/dashboard/dates/[dateId]`        | Igen  | Igen   | —     | Randi részletek                                                                    |
| `/dashboard/dates/[dateId]/edit`   | Igen  | Igen   | —     | Randi szerkesztése                                                                 |
| `/dashboard/dates/[dateId]/memory` | Igen  | Igen   | —     | Emlék hozzáadása                                                                   |
| `/plan`                            | Igen  | Igen   | —     | 12 lépéses randitervező varázsló                                                   |
| `/plan/success`                    | —     | —      | —     | Sikeres tervezés utáni megerősítő oldal                                            |
| `/date/[dateId]`                   | —     | —      | —     | Nyilvános randi megtekintése                                                       |
| `/terms`                           | —     | —      | —     | Felhasználási feltételek                                                           |
| `/privacy`                         | —     | —      | —     | Adatvédelmi nyilatkozat                                                            |
| `/maintenance`                     | —     | —      | —     | Karbantartási üzemmód oldal                                                        |
| `/admin`                           | Igen  | —      | Igen  | Admin dashboard                                                                    |
| `/admin/couples`                   | Igen  | —      | Igen  | Párok kezelése                                                                     |
| `/admin/dates`                     | Igen  | —      | Igen  | Randik kezelése                                                                    |
| `/admin/memories`                  | Igen  | —      | Igen  | Emlékek kezelése                                                                   |
| `/admin/participants`              | Igen  | —      | Igen  | Résztvevők kezelése                                                                |
| `/admin/settings`                  | Igen  | —      | Igen  | App beállítások                                                                    |

**API endpointok:**

| Útvonal                  | Metódus | Leírás                                                                                 |
| ------------------------ | ------- | -------------------------------------------------------------------------------------- |
| `/api/health`            | GET     | Health check — adatbázis kapcsolat tesztelés. Válasz: `{ status, timestamp, version }` |
| `/api/calendar/[planId]` | GET     | ICS naptár fájl letöltés egy randihoz                                                  |

### Auth folyamat

#### Session Hook (`src/hooks.server.ts`)

Minden kérésnél lefut:

1. Beolvassa a `togetherly_session` sütit
2. Érvényesíti a token-t az adatbázisban (hash lookup)
3. Hozzárendeli a `participant` és `ouple` objektumokat az `event.locals`-hoz
4. Érvénytelen/s lejárt sessionök automatikus törlése

#### Verification Code Flow

1. Felhasználó megadja az email címét `/auth` oldalon
2. A rendszer generál egy 6 számjegyű véletlenszerű kódot
3. A kód SHA-256 hashelve tárolódik az adatbázisban (soha nem tárolódik nyers szövegként)
4. Email küldés a kóddal (HTML + plain text sablon)
5. Felhasználó beírja a kódot `/auth/verify` oldalon
6. A hashelt kód összehasonlításra kerül
7. Sikeresség esetén: session token létrehozás, cookie beállítás

#### Rate Limiting

| Művelet        | Korlát        | Időablak |
| -------------- | ------------- | -------- |
| Kód kérés      | 3 kérés       | 15 perc  |
| Kód megadás    | 5 próbálkozás | 15 perc  |
| Kód újraküldés | 3 újraküldés  | 15 perc  |
| Pár létrehozás | 1 próbálkozás | 1 óra    |

#### Cookie beállítások

| Param érték | Beállítás           |
| ----------- | ------------------- |
| `httpOnly`  | `true`              |
| `secure`    | `true` (production) |
| `sameSite`  | `lax`               |
| `path`      | `/`                 |
| `maxAge`    | 30 nap              |

### Adatbázis migráció

#### Auto-migrate induláskor

A `hooks.server.ts` fájlban az `ensureMigrations()` függvény automatikusan futtatja a migrációkat az alkalmazás indulásakor. Nem kell manuálisan futtatni a migrate parancsot.

#### Manuális migráció

```bash
# SQL migráció generálása a schema változásokból
bun run db:generate

# Migrációk futtatása
bun run db:push

# Drizzle Studio megnyitása (adatbázis böngésző)
bun run db:studio
```

#### Migrációs fájlok

A `drizzle/` mappában találhatók a migrációs SQL fájlok. A `meta/_journal.json` naplózza, hogy mely migrációk futottak már le.

### Architektúrai döntések

#### Nincs hagyományos felhasználói fiók

Passwordless auth email verification code-okkal. Nincs jelszó, nincs "elfelejtett jelszó" folyamat. Minden résztvevő email + verification code-al azonosítja magát.

#### Pár, mint határ

Minden adat (randik, emlékek, preferenciák) pár kontextusában tárolódik. Nincs globális felhasználói feed. Minden pár a saját privát terében működik.

#### In-memory Rate Limiting

A rate limiting egy in-memory Map-et használ automatikus takarítással. Egyetlen instance deployment-hez ideális. Több instance esetén Redis vagy hasonló megoldás kellene.

#### Svelte 5 Runes

Az összes store Svelte 5 runes-ot használ (`$state`, `$derived`, `$effect`) a Svelte 4 store-ok helyett. Ez a modern Svelte 5 minta.

#### Auto-Migration on Boot

A migrációk automatikusan futnak az alkalmazás indulásakor. Nem kell külön `bun run db:migrate` parancsot futtatni deploymentkor.

### Docker

#### Gyors indítás

```bash
docker compose up -d
```

Ez elindítja a PostgreSQL-t és az alkalmazást egyben.

#### Docker Compose szolgáltatások

| Szolgáltatás | Kép                  | Port   | Leírás               |
| ------------ | -------------------- | ------ | -------------------- |
| `db`         | `postgres:16-alpine` | `5432` | PostgreSQL adatbázis |
| `app`        | (helyi build)        | `3000` | SvelteKit alkalmazás |

#### Dockerfile

Multi-stage build:

1. **Builder** — `oven/bun:1` alapú, függőségek telepítése és build
2. **Runner** — `oven/bun:1-slim` alapú, csak a szükséges fájlok

Az alkalmazás 50 MiB-os kérésméret-korláttal indul (`BODY_SIZE_LIMIT`), hogy a proxyn keresztüli multipart feltöltések nagyobb fájlrészekkel is működjenek. Ez a HTTP-kérés, nem a teljes fájl méretét korlátozza: a képek méretét továbbra is a `MAX_IMAGE_SIZE_MB` (alapértelmezés: 10 MiB), a videókét a `MAX_VIDEO_SIZE_MB` (alapértelmezés: 100 MiB) szabályozza. Ha a `MULTIPART_PART_SIZE_MB` értékét növeled, állítsd a `BODY_SIZE_LIMIT` értékét is a fájlrész méreténél nagyobbra.

Health check: `GET /api/health` minden 30 másodpercben.

### Admin felület

Az admin felület a `/admin` útvonalon érhető el.

#### Admin jogosultság

- Állítsd be az `ADMIN_EMAIL` környezeti változót
- Ha egy felhasználó ezzel az emaillel regisztrál, automatikusan admin jogot kap
- Az admin felhasználók hozzáférnek az összes pár, randi, emlék és résztvevő kezeléséhez

#### Admin funkciók

- Párok kezelése (listázás, szerkesztés, törlés)
- Randik kezelése (listázás, szerkesztés, állapot módosítás)
- Emlékek kezelése
- Résztvevők kezelése
- App beállítások (max emlékek/randi, karbantartási mód, app név, base URL)
- Cascade delete (adatok törlése pár törlésénél)

### Naplózás

A `src/lib/server/services/logging/logger.ts` fájlban található szintezett naplózási rendszer.

#### Szintek

| Szint   | Használat                          |
| ------- | ---------------------------------- |
| `debug` | Részletes hibakeresési információk |
| `info`  | Általános műveleti naplózás        |
| `warn`  | Figyelmeztetések                   |
| `error` | Hibák                              |

#### JSON formátum

Állítsd be a `LOG_FORMAT=json` környezeti változót strukturált kimenethez:

```json
{
	"timestamp": "2026-07-15T10:30:00.000Z",
	"level": "info",
	"message": "Session created for participant abc-123"
}
```

Alapértelmezett formátum (ember által olvasható):

```
[2026-07-15T10:30:00.000Z] [INFO] Session created for participant abc-123
```

---

## Licenc

Ez egy privát projekt. A jogosulatlan felhasználás tilos.
