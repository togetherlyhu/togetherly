# Togetherly — Implementation Plan

## Overview

**Togetherly** (formerly "Randitervező 2000" / "KETTESBEN") is a private date planner and memory keeper for couples. Any couple can create a private space via passwordless email authentication, plan dates together, and save memories afterward.

**Domain**: togetherly.hu
**Language**: Hungarian UI, neutral romantic tone

## Tech Stack

| Layer     | Technology                                                        |
| --------- | ----------------------------------------------------------------- |
| Framework | SvelteKit 2, Svelte 5 (runes)                                     |
| Styling   | Tailwind CSS v4                                                   |
| Database  | PostgreSQL 16 (Docker)                                            |
| ORM       | Drizzle ORM (postgresql dialect)                                  |
| Driver    | pg (node-postgres)                                                |
| Auth      | Passwordless email codes (SHA-256 hashed, 6-digit, 10-min expiry) |
| Email     | Nodemailer (SMTP)                                                 |
| Runtime   | Bun                                                               |
| Session   | httpOnly secure cookie (`togetherly_session`), 30-day expiry      |
| Migration | Drizzle Kit → `drizzle/` directory                                |

## Database Schema (10 Tables)

### `couples`

Central entity. Each couple has a name and a JSON settings blob.

| Column     | Type      | Notes                                    |
| ---------- | --------- | ---------------------------------------- |
| id         | uuid PK   | Auto-generated                           |
| name       | text      | e.g. "Anna + Bence"                      |
| settings   | jsonb     | Future use (notifications, locale, etc.) |
| created_at | timestamp |                                          |
| updated_at | timestamp |                                          |

### `participants`

Each person in a couple. Links to couple via `couple_id`. Role is `"owner"` or `"partner"`.

| Column      | Type              | Notes                            |
| ----------- | ----------------- | -------------------------------- |
| id          | uuid PK           |                                  |
| couple_id   | uuid FK → couples | Nullable until couple is created |
| name        | text              |                                  |
| email       | text              | Unique per couple context        |
| role        | text              | `"owner"` or `"partner"`         |
| verified_at | timestamp         | Set when email code is verified  |
| created_at  | timestamp         |                                  |

### `verification_codes`

6-digit codes, SHA-256 hashed, 10-minute expiry.

| Column         | Type                   | Notes                            |
| -------------- | ---------------------- | -------------------------------- |
| id             | uuid PK                |                                  |
| participant_id | uuid FK → participants |                                  |
| code_hash      | text                   | SHA-256 hash of the 6-digit code |
| expires_at     | timestamp              | 10 minutes after creation        |
| used_at        | timestamp              | Set when successfully verified   |
| created_at     | timestamp              |                                  |

### `sessions`

32-byte random tokens, SHA-256 hashed for DB lookup.

| Column         | Type                   | Notes                         |
| -------------- | ---------------------- | ----------------------------- |
| id             | uuid PK                |                               |
| participant_id | uuid FK → participants |                               |
| token_hash     | text                   | SHA-256 hash of session token |
| expires_at     | timestamp              | 30 days                       |
| ip_address     | text                   | Optional                      |
| user_agent     | text                   | Optional                      |
| created_at     | timestamp              |                               |

### `dates`

The core entity for planned dates. Linked to a couple and a creator participant.

| Column               | Type                   | Notes                                               |
| -------------------- | ---------------------- | --------------------------------------------------- |
| id                   | text PK                | UUID                                                |
| couple_id            | uuid FK → couples      |                                                     |
| created_by           | uuid FK → participants |                                                     |
| title                | text                   | Auto-generated from date type                       |
| description          | text                   |                                                     |
| status               | text                   | `"idea"`, `"planned"`, `"completed"`, `"cancelled"` |
| date_type            | text                   | Enum value from DateType                            |
| date_type_custom     | text                   | Custom type label                                   |
| mood                 | text                   | Enum value from Mood                                |
| budget               | integer                | In EUR cents or display value                       |
| preferred_date       | text                   | ISO date string                                     |
| preferred_time_slot  | text                   | `"morning"`, `"afternoon"`, `"evening"`, `"night"`  |
| preferred_time_exact | text                   | Optional 24h "HH:mm"                                |
| indoor_outdoor       | text                   | `"indoor"` or `"outdoor"`                           |
| food                 | text                   | Enum value from FoodPreference                      |
| food_custom          | text                   |                                                     |
| weather              | text                   | Enum value from WeatherPreference                   |
| travel_distance      | text                   | `"15"`, `"30"`, `"60"`, `"unlimited"`               |
| dress_code           | text                   | Enum value from DressCode                           |
| surprise_level       | integer                | 0–100                                               |
| notes                | text                   | Free-form                                           |
| ics_content          | text                   | Generated ICS calendar data                         |
| created_at           | timestamp              |                                                     |
| updated_at           | timestamp              |                                                     |

### `date_responses`

Each participant can respond to a planned date with their own answers.

| Column         | Type                   | Notes                              |
| -------------- | ---------------------- | ---------------------------------- |
| id             | uuid PK                |                                    |
| date_id        | uuid FK → dates        |                                    |
| participant_id | uuid FK → participants |                                    |
| answers        | jsonb                  | Their answers to planner questions |
| notes          | text                   |                                    |
| created_at     | timestamp              |                                    |

### `memories`

Post-date reflections. Linked to a date.

| Column          | Type            | Notes                |
| --------------- | --------------- | -------------------- |
| id              | uuid PK         |                      |
| date_id         | uuid FK → dates |                      |
| rating          | integer         | Optional 1–5 or 1–10 |
| notes           | text            |                      |
| favorite_moment | text            |                      |
| created_at      | timestamp       |                      |

### `photos`

Photos attached to memories.

| Column      | Type               | Notes        |
| ----------- | ------------------ | ------------ |
| id          | uuid PK            |              |
| memory_id   | uuid FK → memories |              |
| storage_url | text               | URL to photo |
| alt         | text               | Alt text     |
| uploaded_at | timestamp          |              |

### `couple_preferences`

Each participant's preferences, saved during couple creation wizard.

| Column               | Type                   | Notes                                        |
| -------------------- | ---------------------- | -------------------------------------------- |
| id                   | uuid PK                |                                              |
| couple_id            | uuid FK → couples      |                                              |
| participant_id       | uuid FK → participants |                                              |
| favorite_date_types  | jsonb                  | Array of strings                             |
| interests            | jsonb                  | Array of strings                             |
| budget_preference    | text                   | `"spendo"`, `"balanced"`, `"save"`, `"free"` |
| preferred_activities | jsonb                  | Array of strings                             |
| dislikes             | jsonb                  | Array of strings                             |
| created_at           | timestamp              |                                              |
| updated_at           | timestamp              |                                              |

### `date_plans` (LEGACY — to be removed)

Old table from pre-auth era. No couple context. Kept during Phase 5 transition. Will be dropped in Phase 6.

---

## Environment Variables

| Variable          | Required | Description                            |
| ----------------- | -------- | -------------------------------------- |
| `DATABASE_URL`    | Yes      | PostgreSQL connection string           |
| `SMTP_HOST`       | Yes      | SMTP server hostname                   |
| `SMTP_PORT`       | No       | SMTP port (default: 587)               |
| `SMTP_SECURE`     | No       | Use TLS (default: false)               |
| `SMTP_USER`       | No       | SMTP username                          |
| `SMTP_PASS`       | No       | SMTP password                          |
| `SMTP_FROM_NAME`  | No       | Sender name (default: "Togetherly")    |
| `SMTP_FROM_EMAIL` | Yes      | Sender email address                   |
| `APP_BASE_URL`    | Yes      | App URL (e.g. `http://localhost:5173`) |

---

## Route Map

| Route                    | Auth | Couple | Purpose                                                   |
| ------------------------ | ---- | ------ | --------------------------------------------------------- |
| `/`                      | —    | —      | Landing page with CTA to `/create`                        |
| `/auth`                  | —    | —      | Email entry → sends verification code                     |
| `/auth/verify`           | —    | —      | 6-digit code entry → creates session → redirects          |
| `/auth/logout`           | Any  | —      | Destroys session → redirects to `/`                       |
| `/create`                | Yes  | No     | 3-step wizard: your info, partner info, preferences       |
| `/dashboard`             | Yes  | Yes    | Home for authenticated couples: list dates, quick actions |
| `/plan`                  | Yes  | Yes    | 12-step date planner wizard                               |
| `/plan/success`          | —    | —      | Confirmation page after date creation                     |
| `/api/calendar/[planId]` | —    | —      | ICS calendar file download                                |

---

## Implementation Phases

### Phase 0 — Branding & Cleanup ✅

**Goal**: Rename from "Randitervező 2000" / "KETTESBEN" to "Togetherly" across the entire app. Remove all pet names and couple-specific references. Clean up legacy code.

**What was done**:

- Renamed all occurrences of "Randitervező 2000" → "Togetherly" in all files
- Renamed "KETTESBEN" → "Togetherly" in UI
- Removed Hungarian pet names ("nyuszim", "drágám", "manó", "kicsim") from:
  - `questions.ts` — question copy
  - `email.ts` — email templates
  - `ruleBasedProvider.ts` — suggestion copy
  - `success/+page.svelte` — success page
- Deleted `BirthdayGate.svelte` and `/api/verify` endpoint
- Removed `config.people` from `env.ts`
- Updated localStorage prefix from old prefix to `togetherly:`
- Updated landing page CTAs to point to `/create`
- Made `sendDatePlanEmail` recipients dynamic (array param instead of hardcoded)

**Files modified**: `questions.ts`, `email.ts`, `ruleBasedProvider.ts`, `success/+page.svelte`, `env.ts`, `+page.svelte`, `BirthdayGate.svelte` (deleted), `/api/verify` (deleted)

---

### Phase 1 — PostgreSQL Migration ✅

**Goal**: Migrate from SQLite (better-sqlite3) to PostgreSQL with Drizzle ORM.

**What was done**:

- Added `postgres:16-alpine` service to `docker-compose.yml`
- Removed `better-sqlite3` and `@types/better-sqlite3` from dependencies
- Added `pg` and `@types/pg` to dependencies
- Rewrote `drizzle.config.ts` with `dialect: 'postgresql'`
- Rewrote `db/index.ts` to use `Pool` from `pg` + `drizzle-orm/node-postgres`
- Rewrote `db/migrate.ts` to use async `node-postgres/migrator`
- Removed native build dependencies from Dockerfile
- Updated `DATABASE_URL` to PostgreSQL connection string format

**Files modified**: `docker-compose.yml`, `package.json`, `drizzle.config.ts`, `db/index.ts`, `db/migrate.ts`, `Dockerfile`, `.env`, `.env.example`

---

### Phase 2 — Full Schema ✅

**Goal**: Define all 10 PostgreSQL tables with proper foreign keys.

**What was done**:

- Created complete Drizzle schema with all tables:
  - `couples`, `participants`, `verification_codes`, `sessions`
  - `dates` (new), `date_plans` (legacy, kept during transition)
  - `date_responses`, `memories`, `photos`, `couple_preferences`
- All foreign keys defined with proper `references()`
- Generated migration: `drizzle/0000_broad_wong.sql`

**Files modified**: `src/lib/server/db/schema.ts`

---

### Phase 3 — Auth System ✅

**Goal**: Passwordless email authentication with verification codes and session management.

**What was done**:

#### Rate Limiter (`src/lib/server/services/rateLimit.ts`)

- In-memory Map-based rate limiter
- Automatic cleanup of expired entries every 5 minutes
- `checkRateLimit(key, maxAttempts, windowMs)` → boolean
- `resetRateLimit(key)` for manual reset

#### Auth Service (`src/lib/server/services/auth.ts`)

- `hashValue(value)` — SHA-256 hashing
- `generateVerificationCode()` — 6-digit random numeric code
- `createVerificationCode(participantId)` — hash + store with 10min expiry
- `verifyCode(participantId, code)` — validate hash, mark used, mark participant verified
- `createSession(participantId, ip?, ua?)` — 32-byte random token, 30-day expiry
- `validateSession(token)` — hash lookup, return participant record
- `destroySession(token)` — delete from DB
- `findParticipantByEmail(email)` — lookup by email
- `createParticipant(name, email, role, coupleId?)` — insert new participant

#### App.Locals (`src/app.d.ts`)

```typescript
interface Locals {
	participant: ParticipantRecord | null;
	couple: CoupleRecord | null;
}
```

#### Session Hook (`src/hooks.server.ts`)

- Reads `togetherly_session` cookie on every request
- Validates token against DB
- Attaches `participant` and `couple` to `event.locals`
- Clears invalid/expired sessions automatically

#### Auth Routes

| Route          | Purpose                                                       |
| -------------- | ------------------------------------------------------------- |
| `/auth`        | Email entry form → sends code → redirects to verify           |
| `/auth/verify` | 6-digit code entry → creates session → redirects to dashboard |
| `/auth/logout` | Destroys session → clears cookie → redirects to `/`           |

#### Verification Email

- Branded HTML template with gradient header
- 6-digit code prominently displayed
- 10-minute expiry notice
- Plain text fallback

#### Security

- Rate limiting: 3 code requests / 15min, 5 code attempts / 15min, 3 resends / 15min
- All codes SHA-256 hashed (never stored plaintext)
- Sessions: httpOnly, secure, sameSite=lax, 30-day expiry

**Files created/modified**: `rateLimit.ts`, `auth.ts`, `app.d.ts`, `hooks.server.ts`, `email.ts`, `/auth/+page.server.ts`, `/auth/+page.svelte`, `/auth/verify/+page.server.ts`, `/auth/verify/+page.svelte`, `/auth/logout/+page.server.ts`

---

### Phase 4 — Couple Creation Flow ✅

**Goal**: Multi-step wizard for creating a couple space with partner invitation.

**What was done**:

#### Couple Creation Wizard (`/create`)

3-step wizard:

1. **Your info** — Name (pre-filled from session)
2. **Partner info** — Name + email (sends invitation email)
3. **Preferences** — Chip-based picker for date types, interests, budget, dislikes

Server action:

1. Creates couple record
2. Updates owner's participant with name + couple_id
3. Creates partner participant with couple_id
4. Saves couple preferences
5. Sends verification email to creator
6. Sends invitation email to partner
7. Redirects to verify page with `coupleCreated=1` param

Rate limited: 1 attempt/hour per participant.

#### Invitation Email (`email.ts`)

- Branded HTML template with "Csatlakozom" (I'll join) CTA
- Links to `/auth` for partner to enter their email
- Plain text fallback

#### Dashboard (`/dashboard`)

Post-login landing page showing:

- Couple name and participants
- List of planned dates
- Empty state with CTA to create first date
- Logout button

#### Auth Flow Updates

- `/auth/verify` now accepts `coupleCreated=1` query param to show success message
- Partner joining works automatically via existing auth flow (email → code → session → dashboard)

**Files created/modified**: `/create/+page.server.ts`, `/create/+page.svelte`, `email.ts`, `/dashboard/+page.server.ts`, `/dashboard/+page.svelte`, `/auth/verify/+page.server.ts`, `/auth/verify/+page.svelte`

---

### Phase 5 — Integrate Planner with Couples ✅

**Goal**: Wire the existing date planner to save dates to the new `dates` table with couple context.

**What was done**:

#### `/plan` Server Action

- Requires authentication (`locals.participant`) and couple (`locals.couple`)
- Redirects to `/auth` or `/create` if missing
- Saves to `dates` table (not legacy `datePlans`) with:
  - `coupleId` from session
  - `createdBy` from participant
  - Auto-generated `title` from date type label
  - `status: 'planned'`
- Looks up couple participants from DB for email recipients
- Sends date plan email to all couple members

#### `/plan/success` Server

- Queries `dates` table instead of legacy `datePlans`
- Passes `title` through to success page

#### `/plan/success` UI

- Added "Kezelőpult" (Dashboard) button as primary action
- Kept "Főoldal" (Home) as secondary option

#### Auth Gate

- `/plan` now requires login + couple
- Unauthenticated → `/auth`
- No couple → `/create`

**Files modified**: `/plan/+page.server.ts`, `/plan/success/+page.server.ts`, `/plan/success/+page.svelte`

---

### Phase 6 — Cleanup & Memories (NEXT)

**Goal**: Remove legacy `date_plans` table, add memory/reflection features, polish dashboard.

**Planned work**:

1. Drop legacy `datePlans` table from schema and migration
2. Create `/dashboard/dates/[dateId]` route for date detail view
3. Add memory creation flow (post-date reflection: rating, notes, favorite moment)
4. Add photo upload stub (storage URL for now)
5. Update dashboard to show date statuses and link to detail views
6. Add date status management (mark as completed/cancelled)

**Files to create/modify**:

- `src/lib/server/db/schema.ts` — remove `datePlans` table
- `drizzle/` — new migration to drop table
- `src/routes/dashboard/dates/[dateId]/+page.server.ts` — date detail loader
- `src/routes/dashboard/dates/[dateId]/+page.svelte` — date detail UI
- `src/routes/dashboard/dates/[dateId]/memory/+page.server.ts` — memory form action
- `src/routes/dashboard/dates/[dateId]/memory/+page.svelte` — memory form UI
- `src/routes/dashboard/+page.svelte` — update with date statuses

---

### Phase 7 — Polish & Production ✅

**Goal**: Final polish, error handling, deployment readiness.

**What was done**:

#### Navigation Loading Indicator (`+layout.svelte`)
- Subtle top-bar animation during page transitions
- Uses Svelte 5 `navigating` state for real-time feedback
- Skip-to-content link for keyboard accessibility
- Enhanced `<html lang="hu">` and comprehensive meta tags

#### Error Page (`+error.svelte`)
- Context-aware error messages for 401, 403, 404, 500
- Role="alert" and aria-live for screen readers
- Smart button layout: auth errors → login button, others → retry/home
- `aria-hidden` on decorative icons

#### Health Check Endpoint (`/api/health`)
- GET `/api/health` → `{ status, timestamp, version }`
- Tests actual DB connectivity with `SELECT 1`
- Returns 503 with error details on failure
- Used by Docker HEALTHCHECK

#### Structured Logging (`logger.ts`)
- Optional JSON output via `LOG_FORMAT=json` env var
- Structured fields: timestamp, level, message, meta
- Compatible with log aggregators (Grafana, Datadog, etc.)
- Default remains human-readable text

#### Database Pool (`db/index.ts`)
- Connection pool: max 20, idle timeout 30s, connect timeout 5s
- Error handler logs unexpected pool errors
- `closePool()` export for graceful shutdown

#### Docker Hardening (`Dockerfile`)
- Switched to `oven/bun:1` base images (consistent with dev)
- Added HEALTHCHECK directive
- Health check polls `/api/health` every 30s

#### Environment Config
- Added `LOG_FORMAT` variable to `env.ts` and `.env.example`

**Files created/modified**: `+layout.svelte`, `+error.svelte`, `app.html`, `db/index.ts`, `logger.ts`, `env.ts`, `Dockerfile`, `.env.example`, `/api/health/+server.ts`

---

## Architecture Decisions

### No Traditional User Accounts

Passwordless auth via email verification codes. No passwords, no "forgot password" flow. Each participant is identified by email + verification code.

### Couple as Boundary

All data (dates, memories, preferences) is scoped to a couple. There is no global user feed. Each couple has their own private space.

### Legacy Table kept During Transition

The `date_plans` table is kept during Phases 3–5 to avoid breaking the planner while auth is being built. It will be dropped in Phase 6.

### In-Memory Rate Limiting

Rate limiting uses an in-memory Map with automatic cleanup. Suitable for single-instance deployment. For multi-instance, would need Redis or similar.

### Svelte 5 Runes

All stores use Svelte 5 runes (`$state`, `$derived`, `$effect`) instead of Svelte 4 stores. This is the modern Svelte 5 pattern.

---

## Key File Reference

| File | Purpose |
|------|---------|
| `src/hooks.server.ts` | Session validation on every request |
| `src/app.d.ts` | App.Locals type definitions |
| `src/app.html` | HTML shell with meta tags |
| `src/routes/+layout.svelte` | Root layout with navigation loading, skip-link, OG tags |
| `src/routes/+error.svelte` | Context-aware error page |
| `src/routes/api/health/+server.ts` | Health check endpoint |
| `src/lib/server/db/schema.ts` | Full PostgreSQL schema (9 tables, legacy removed) |
| `src/lib/server/db/index.ts` | PostgreSQL connection pool with config |
| `src/lib/server/db/migrate.ts` | Async migration runner |
| `src/lib/server/services/auth.ts` | Core auth: codes, sessions, hashing |
| `src/lib/server/services/rateLimit.ts` | In-memory rate limiter |
| `src/lib/server/services/email.ts` | All email templates (verification, invitation, date plan) |
| `src/lib/server/services/calendar.ts` | ICS calendar generation |
| `src/lib/server/services/logging/logger.ts` | Leveled logger with optional JSON output |
| `src/lib/server/services/suggestions/ruleBasedProvider.ts` | Date suggestion engine |
| `src/lib/server/config/env.ts` | Centralized environment config |
| `Dockerfile` | Multi-stage Bun build with health check |
| `docker-compose.yml` | PostgreSQL + app services |
| `IMPLEMENTATION_PLAN.md` | This document |
| `src/lib/data/questions.ts`                                | Planner question copy and options                         |
| `src/lib/types/datePlan.ts`                                | DatePlanInput type and enums                              |
| `src/lib/stores/planner.svelte.ts`                         | Wizard state machine (runes)                              |
| `docker-compose.yml`                                       | PostgreSQL + app services                                 |
| `drizzle.config.ts`                                        | Drizzle Kit configuration                                 |
