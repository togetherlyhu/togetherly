# Homepage Redesign + ToS / Privacy Pages

## Overview

Redesign the Togetherly homepage for new guests with feature highlights and "how it works" steps. Add Terms of Service and Privacy Policy pages. Logged-in users get redirected straight to `/dashboard`.

## Decisions

- **Features to highlight:** Private spaces, date planning, memories, passwordless login (4 cards, kept simple)
- **Legal content:** Realistic Hungarian placeholder text (not final legal copy)
- **Logged-in users:** Redirect `/` → `/dashboard` (no condensed homepage)
- **ToS / Privacy:** Separate pages at `/terms` and `/privacy`

---

## Implementation Steps

### Step 1: Homepage redirect for logged-in users

**File:** `src/routes/+page.server.ts` (new)

- `load` function checks `locals.participant`
- If logged in + has couple → redirect to `/dashboard`
- If logged in + no couple → redirect to `/create`
- Otherwise return nothing (guest sees homepage)

### Step 2: Redesign homepage

**File:** `src/routes/+page.svelte` (edit)

Structure:

1. **Hero** — Keep existing `<Hero>` component, CTA "Létrehozom a terünket" → `/create`
2. **"Hogyan működik?"** — Keep existing 3-step card grid (create space → invite partner → plan dates)
3. **"Mit nyújt a Togetherly?"** — NEW 4-card grid:
   - **Privát közös tér** — Kizárólagos helyetek, csak ti fértek hozzá (icon: `Lock`)
   - **Randitervező** — Ötleteljetek, tervezzetek, valósítsatok meg randikat (icon: `CalendarHeart`)
   - **Emlékek** — Őrizzétek meg a legszebb pillanatokat (icon: `BookHeart`)
   - **Jelszó nélküli bejelentkezés** — Egyszerű email-es kód (icon: `Sparkles`)
4. **CTA banner** — "Készen álltok?" with button to `/create`
5. **Footer** — Updated with `/terms` and `/privacy` links

Reuses: `AnimatedCard`, `AnimatedButton`, `Hero`, `FloatingHeart`, `AnimatedBackground`, `Footer`.

### Step 3: ToS page

**File:** `src/routes/terms/+page.svelte` (new)

Hungarian placeholder content, sections:

- Általános tudnivalók
- Szolgáltatás leírása
- Felhasználói kötelezettségek
- Szellemi tulajdon
- Felelősség korlátozása
- A szolgáltatás módosítása
- Kapcsolat

### Step 4: Privacy page

**File:** `src/routes/privacy/+page.svelte` (new)

Hungarian placeholder content, sections:

- Adatkezelő
- Gyűjtött adatok
- Adatok felhasználása
- Sütik (cookies)
- Adatok megőrzése
- Felhasználói jogok
- Kapcsolat

### Step 5: Update Footer

**File:** `src/lib/components/layout/Footer.svelte` (edit)

Add links: "Felhasználási feltételek" → `/terms`, "Adatvédelem" → `/privacy`

### Step 6: Remove noindex

**File:** `src/routes/+layout.svelte` (edit)

Remove `<meta name="robots" content="noindex, nofollow" />` — public pages now exist.

---

## Files Summary

| File                                      | Action                               |
| ----------------------------------------- | ------------------------------------ |
| `IMPLEMENTATION_PLAN.md`                  | Created                              |
| `src/routes/+page.server.ts`              | New — redirect logged-in users       |
| `src/routes/+page.svelte`                 | Edit — features section + CTA banner |
| `src/routes/terms/+page.svelte`           | New — ToS page                       |
| `src/routes/privacy/+page.svelte`         | New — Privacy page                   |
| `src/lib/components/layout/Footer.svelte` | Edit — add legal links               |
| `src/routes/+layout.svelte`               | Edit — remove noindex                |

## Out of Scope

- No backend/schema/API changes
- No new dependencies
- No i18n system (Hungarian only)
