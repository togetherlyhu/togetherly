# Togetherly — Complete UI/UX Modernization: Implementation Plan

> Plan Mode output. No files changed during planning. This is a detailed, codebase-grounded plan. Implementation should be executed phase by phase.

---

## 1. Current Architecture & Technology Assessment

### Stack (verified from `package.json`, `vite.config.ts`, `README.md`)
- **Framework:** SvelteKit 2 + Svelte 5 (runes forced globally via `vite.config.ts`).
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), self-hosted fonts (Geist variable, Instrument Serif), CSS custom properties in `src/lib/styles/*`.
- **DB:** PostgreSQL 16 + Drizzle ORM; auto-migrate on boot (`hooks.server.ts` → `ensureMigrations`).
- **Auth:** Passwordless email 6-digit codes (SHA-256, 10 min) + httpOnly session cookie (30 days).
- **Storage:** Cloudflare R2 via AWS SDK v3 (already migrated; `storage_provider` default `r2`).
- **Animation:** `motion` 12.42 (Motion One) + Svelte transitions (`fly`, `slide`, `fade`) + CSS keyframes; shared constants in `src/lib/motion/easings.ts` and `transitions.ts`.
- **Icons:** `lucide-svelte`. **Markdown:** `marked`. **Email:** Nodemailer. **Calendar:** ical-generator.

### Route map (from `src/routes`)
- Public: `/`, `/auth`, `/auth/verify`, `/auth/choose`, `/terms`, `/privacy`, `/maintenance`, `/date/[dateId]`, `/plan/success`.
- Onboarding: `/create` (3-step wizard).
- App (couple required): `/dashboard`, `/dashboard/calendar`, `/dashboard/dates/[dateId]`, `/.../edit`, `/.../memory`, `/dashboard/gallery`, `/dashboard/settings`, `/plan` (12-step wizard), `/changelog`, `/changelog/[id]`.
- Admin (`/admin/*`): dashboard, couples, participants, dates, memories, files, logs, changelog (+new/edit), notifications, settings.
- API: `/api/health`, `/api/calendar/[planId]`, `/api/upload/*`, `/api/files/*`.

### State management
- Svelte 5 rune stores: `theme.svelte.ts`, `motionPreference.svelte.ts`, `toast.svelte.ts`, `planner.svelte.ts`, `adminNotifications.svelte.ts`, `changelogNotification.svelte.ts`.
- Server state via SvelteKit `load`/form actions; `invalidateAll()` on upload changes.

### Existing UI foundation (strengths to preserve)
- Design tokens: `theme.css` (light) + `dark.css` (dark) exposing CSS vars + Tailwind `@theme` (blush scale, rosegold, mist, ink, radii, shadows, easings).
- Reusable components: `AnimatedCard`, `AnimatedButton` (ripple), `Dialog`, `Drawer`, `Slider`, `OptionGrid`, `SegmentedToggle`, `SearchInput`, `FilterDropdown`, `Chip`, `Badge`, `IconButton`, `ImagePreview`, `ProgressBar`, `Toast`/`ToastContainer`, `Logo`, `Hero`, `Footer`, `BottomNav`, `AnimatedBackground`, `FloatingHeart`, `Confetti`.
- Reduced-motion CSS guard in `base.css`; theme transition class.
- View Transitions already wired in `app.css` (`::view-transition-old/new(root)`).
- Skip link + focus-visible outline in `base.css`.

### Data model (from `schema.ts`)
10+ tables: `couples`, `participants`, `verification_codes`, `sessions`, `dates` (rich fields), `date_responses`, `memories`, `photos` (with `fileId`, `sortOrder`), `couple_preferences`, `app_settings`, `logs`, `admin_notifications`, `changelog_entries`, `changelog_reads`, `files`, `upload_sessions`. R2 storage provider default already `r2`.

---

## 2. Existing UI/UX Problems & Opportunities

### Problems observed
1. **Inconsistent visual language.** Status colors use generic Tailwind (`bg-purple-100`, `bg-blue-100`, `bg-green-100`, `bg-red-100`) instead of brand/semantic tokens; some components reference undefined tokens (`text-dim`, `--accent-muted`, `--surface-elevated` in some contexts).
2. **Dashboard is a plain vertical list** (max-width 600px) with no hero highlight, no upcoming-date card, no recent memories, no quick-action prominence. Empty state is one line of text.
3. **Date cards are text-only** — no imagery, no progress, no emotional presentation despite rich data.
4. **Navigation is fragmented:** dashboard uses bottom bar (desktop) + mobile FAB sheet; admin uses sidebar; landing has a floating theme toggle. No top app bar, no breadcrumbs, no consistent “New date” affordance.
5. **Mobile bottom nav overlaps content** (fixed padding hacks); FAB-only mobile menu is discoverable but not conventional.
6. **Gallery is a basic grid** with hover-only overlays/actions; lightbox is functional but plain and not animated; no timeline/grouping.
7. **Dark mode is a color inversion-ish** with some hardcoded light colors leaking in; shadows not tuned; accent glows identical.
8. **Animations are scattered and inconsistent:** view transitions slide; list items don’t animate in/out; `slideFade` uses `position: absolute` which can collapse layout; no staggered reveals on dashboard; confetti/heart bursts only on a few screens.
9. **Accessibility gaps:** `confirm()` for destructive actions; several `svelte-ignore a11y_*`; lightbox role as `button` on overlay; focus not trapped in Dialog; no `aria-live` for status changes; some touch targets <44px.
10. **SEO:** per-route titles exist but no per-page OG/Twitter metadata; no sitemap.
11. **Performance:** images use `loading="lazy"` but no `srcset`/sizes; large single-file pages (plan wizard ~630 lines) bundle everything; `invalidateAll()` on every upload change.
12. **Admin panel** looks like a generic admin template, not aligned with brand; hardcoded “v0.0.1”.
13. **Empty states** are minimal text; no illustrations.
14. **No relationship-centric features** beyond dates/memories (timeline, milestones, countdowns, suggestions surface) even though data supports them.

### Opportunities
- Leverage existing token + component foundation; refactor rather than replace.
- Use existing `motion` + Svelte transitions + View Transitions API (already wired) for a unified system.
- Surface existing backend capabilities: `src/lib/server/services/suggestions/*`, `couple_preferences`, `changelog`, admin notifications — several are under-used in UI.
- Hungarian-language, romantic-but-neutral tone is an asset; editorial typography (Instrument Serif) already present.

---

## 3. Proposed Visual Direction & Design System

**Direction: Modern Romantic Editorial + Premium Lifestyle SaaS** — elegant, warm, layered, editorial. Recognizably Togetherly.

### Palette (refine, keep brand)
- Brand core: `#e8749e` (primary), `#d1487c` (deep), `#ffc0cb` (soft), `#fff7fa` (bg). Keep.
- Add complementary: warm rose-gold `#b76e79`, soft peach `#fde4e1`, muted sage `#7c9a8a` (success), amber `#d99a3a` (warning), slate-ink `#2b2230`.
- Neutrals: warm grays (ink scale) instead of cold slate. Avoid pure black/white in light mode.
- Dark mode: rich layered ink (`#0b0c0f` / `#14161b` / `#1c1f26` / `#262a33`) with subtle pink-tinted borders and glows; accents one step brighter.

### Typography
- Display/editorial: **Instrument Serif** (headlines, hero, card titles) — already loaded.
- UI/body: **Geist** variable — already loaded.
- Scale: fluid type via `clamp()` for hero (e.g. `clamp(2.25rem, 5vw, 3.75rem)`). Tight tracking on display, relaxed leading on body.
- Hungarian diacritics already covered (latin-ext).

### Surfaces & depth
- Layered surfaces: `surface-0` (page bg), `surface-1` (cards), `surface-2` (elevated/popovers), `surface-3` (modals).
- Glassmorphism **sparingly**: top nav, modal scrim, hero overlay only — not every card.
- Shadows: soft diffused + subtle glow for interactive; dark mode uses inner top highlight + glow instead of heavy drop shadows.
- Radii: keep `md/lg/xl/2xl` but reserve `2xl` for hero cards/modals; use `lg` for standard cards; `md` for controls.

### Token layer changes (`src/lib/styles/theme.css`, `dark.css`, `base.css`)
- Expand semantic tokens: `--surface-0..3`, `--text-primary/secondary/muted/disabled`, `--border-subtle/strong`, `--accent-muted/glow`, `--success/warning/danger/info` + `-muted` variants.
- Add motion tokens: `--duration-fast/base/slow`, `--ease-out-soft` (already), `--shadow-*` (already).
- Add z-index scale: `--z-base/dropdown/sticky/modal/toast`.
- Map all to Tailwind `@theme` so utilities like `bg-surface-2`, `text-text-muted` work.
- Remove hardcoded generic colors from components; replace `bg-purple-100` status chips with token-based status variants.

### Status system
- Replace `dateStatus.ts` generic colors with brand-aligned semantic variants: idea = rose-gold, planned = blush, completed = sage, cancelled = danger. Define in tokens + `dateStatus.ts`.

---

## 4. Proposed Navigation & Information Architecture

### App shell (new `AppShell.svelte`)
- **Desktop (≥768px):** slim top app bar — logo left, primary nav (Kezdőlap, Naptár, Tervezés, Galéria) center, right cluster (search optional, theme toggle, notifications, avatar menu with Settings/Logout). Sticky with backdrop blur.
- **Mobile (<768px):** bottom tab bar (Home, Calendar, Plan FAB, Gallery, More). “More” opens a sheet with Settings, Changelog, Logout, theme. Floating center FAB for “New date” (already pattern) but standardized.
- Admin keeps its sidebar but restyled to match app shell; mobile header retained.

### Navigation improvements
- Breadcrumbs on detail/edit/memory pages (`Dashboard / Randik / {title}`).
- Persistent “Új randi” CTA in top bar (desktop) and FAB (mobile).
- Context-aware back links already exist; formalize as `PageHeader` with back + title + actions.
- Settings reorganized into sections: Profil & tér, Megjelenés, Értesítések, Adatok & export, Veszélyzóna.

### Why
- Current bottom nav on desktop wastes vertical space and hides primary actions; top bar is conventional for SaaS and frees content width.
- Files affected: `BottomNav.svelte` (refactor/split), `dashboard/+layout.svelte`, `admin/+layout.svelte`, new `AppShell`, `TopNav`, `BottomTabBar`, `PageHeader`, `Breadcrumb`.

### Frontend/backend/db
- Frontend only. No API/db changes.

---

## 5. Page-by-Page Redesign Strategy

Each entry: **What changes / Why / Affected files / F/B/DB**.

### Landing (`/`, `+page.svelte`, `Hero.svelte`, `Footer.svelte`)
- What: editorial hero with large Instrument Serif headline, animated gradient mesh background, staggered feature cards, social proof/feature strip, “How it works” timeline, CTA banner with heart animation, changelog “What’s new” as a subtle strip. Add OG image.
- Why: first impression; premium feel; better conversion.
- Files: `src/routes/+page.svelte`, `src/lib/components/layout/Hero.svelte`, `Footer.svelte`, `AnimatedBackground.svelte`.
- F only.

### Auth (`/auth`, `/auth/verify`, `/auth/choose`)
- What: centered card with large serif title, OTP-style 6-digit input with auto-advance and success animation, resend cooldown with animated progress, “couple created” celebration (Confetti), smoother transitions.
- Why: trust + delight at entry.
- Files: `src/routes/auth/*`, `AnimatedCard`, `AnimatedButton`.
- F only.

### Create (`/create`)
- What: refine 3-step wizard with animated step transitions (slideFade), progress indicator with phase labels, chip groups with spring selection, validation inline, celebratory success. Keep logic.
- Why: onboarding quality.
- Files: `src/routes/create/+page.svelte`.
- F only.

### Dashboard (`/dashboard`)
- What: new layout — personalized greeting with time-of-day, couple avatar group, space name editable inline, **hero “next date” card** with countdown, quick actions (Plan, Calendar, Gallery, Add memory), **upcoming dates horizontal carousel**, **recent memories strip**, filters retained but collapsible, beautiful empty state with illustration + CTA.
- Why: core screen; currently a list. Makes the app feel alive and useful.
- Files: `src/routes/dashboard/+page.svelte`, `+page.server.ts` (add recent memories + next date derived data — server-side aggregation only, no schema change), new components `NextDateCard`, `QuickActions`, `MemoryStrip`, `DateCarousel`.
- F + light S (load function aggregation). No DB change.

### Calendar (`/dashboard/calendar`)
- What: keep strong base; refine visual: month grid with subtle selected glow, animated day popover (slide), swipe gestures retained, agenda list with status chips, “add date for this day” CTA, empty month illustration. Add week view toggle (optional, Phase 4).
- Why: already good; polish + consistency.
- Files: `src/routes/dashboard/calendar/+page.svelte`.
- F only.

### Date detail (`/dashboard/dates/[dateId]`)
- What: hero header with title + status stepper (not chips), detail cards in a responsive grid with icons, notes as a quote-style block, memories as a timeline with photo grid, ICS download as a prominent action, edit/delete in a kebab menu, “Add memory” CTA when completed. Animate status changes.
- Why: emotional presentation of a date.
- Files: `src/routes/dashboard/dates/[dateId]/+page.svelte`, `+page.server.ts`.
- F only (maybe light S).

### Date edit (`/dashboard/dates/[dateId]/edit`)
- What: form with grouped sections, sticky save bar, validation, success toast + redirect.
- Why: usability.
- Files: edit page (apply same patterns).
- F only.

### Memory add (`/dashboard/dates/[dateId]/memory`)
- What: refine rating stars (animated fill), drag-and-drop photo grid with previews and reorder, progress during upload, success celebration (heart burst + confetti).
- Why: emotional capture.
- Files: memory page.
- F only (uses existing upload pipeline).

### Gallery (`/dashboard/gallery`)
- What: masonry/grid with hover actions, filter pills, **timeline grouping by date**, lightbox with keyboard + swipe + animated transitions, download/delete confirm via `Dialog` (not `confirm()`), empty state illustration.
- Why: shared memories presentation.
- Files: gallery page, `ImagePreview`.
- F only.

### Settings (`/dashboard/settings`)
- What: sectioned layout, avatar upload, space name, preferences (existing couple_preferences), theme selector with live preview, data export, danger zone. Use new `FormField`/`Section` components.
- Why: clarity.
- Files: settings page.
- F only (may surface existing couple_preferences editing if not already).

### Plan wizard (`/plan`)
- What: keep 12 steps; improve progress (phase labels already), step transitions (directional), option cards with icons + descriptions, calendar picker polish, review screen as a beautiful summary with edit jumps, autosave indicator, “resume” dialog polish, success page with confetti + next actions (view date, add to calendar, share).
- Why: core conversion flow.
- Files: `src/routes/plan/+page.svelte`, `plan/success/+page.svelte`, planner components.
- F only.

### Public date (`/date/[dateId]`)
- What: read-only beautiful view for sharing; OG metadata.
- Why: sharing.
- Files: date public page.
- F + SEO.

### Changelog (`/changelog`, `/changelog/[id]`)
- What: refine timeline, category badges, markdown rendering, featured highlight.
- Why: consistency.
- Files: changelog pages + components.
- F only.

### Admin (`/admin/*`)
- What: restyle to brand tokens, improve tables (responsive cards on mobile), filters, bulk actions remain, notifications center with read/unread, settings form polish. Keep functionality.
- Why: admin usability without breaking.
- Files: admin pages + layout.
- F only.

---

## 6. Animation & Interaction Specification

### System principles
- Use **motion tokens** (`DURATION`, `EASE_OUT`) everywhere; no ad-hoc timings.
- Prefer **Svelte transitions** for simple enter/leave; **Motion One** (`motion`) for complex/gesture/physics; **View Transitions API** for route changes (already wired; enhance with named transitions).
- Respect `motionPreference.reduced` (store) and the CSS guard.
- Animate transform/opacity only; avoid layout animation except `flip` for lists.

### Page transitions
- Root view transition: fade + subtle vertical slide (already 300ms). Enhance with per-route direction for wizard steps (already `slideFade`).
- Key routes by pathname in `+layout.svelte`? SvelteKit handles; use `onNavigate` + `document.startViewTransition` for richer control (optional).
- No loading flashes: use skeletons + `deferred` data where appropriate; keep `data-sveltekit-preload-data="hover"`.

### Hover effects
- Cards: `hover:-translate-y-1`, shadow elevation, border accent; image zoom (scale 1.03) inside overflow-hidden.
- Buttons: ripple (exists) + brightness + active scale 0.97.
- Icons: subtle scale/rotate on hover for interactive icons.
- Borders: gradient border on focus/hover for inputs.

### Micro-interactions
- Toggles/checkboxes: spring checkmark draw; switches slide with spring.
- Calendar day: selected pulse + dot bounce.
- Toasts: slide+fade (exists popIn); swipe-to-dismiss (optional).
- Modals: backdrop fade + content pop/slide; focus trap; ESC close.
- Dropdowns/popovers: scale-from-origin + fade.
- Empty states: subtle floating illustration.
- Loading: skeleton shimmer + spinner; button spinner (exists).
- Progress bars: animated fill on mount.

### Delightful details
- Heart burst on: date created, memory saved, date completed. Use `FloatingHeart` mode="burst" + `Confetti`.
- Subtle floating decorative elements on hero/dashboard (already `AnimatedBackground`, `FloatingHeart`).
- Animated progress indicators (wizard).
- Smooth expand/collapse (Svelte `slide`).
- Background motion only on selected screens (hero, auth, dashboard hero) and gated by reduced motion.

### Accessibility
- All animations disabled under `prefers-reduced-motion` (CSS guard + store check).
- No animation blocks interaction (pointer-events none on decorative).

---

## 7. Dark Mode Implementation Strategy

- Dark mode already tokenized via `.dark` overrides in `dark.css`. Refine:
  - Richer layered surfaces (4 levels) with subtle pink-tinted borders.
  - Text contrast ≥ WCAG AA (primary ~#f5f5f6 on #0f1012).
  - Accents one step brighter; glows reduced opacity to avoid harshness.
  - Shadows replaced with inner highlights + soft glows.
  - Page gradient dark version with subtle radial pink (already).
- Ensure **every component uses tokens**, not hardcoded light colors (audit `bg-purple-*`, `text-ink-400` etc.).
- Theme toggle with smooth transition (already `.theme-transition`).
- PWA `theme-color` updates (already).
- Persist preference (already) + system default.
- Test all screens in both themes.

### Files
- `src/lib/styles/dark.css`, `theme.css`, `base.css`, all components/pages (audit).

---

## 8. Responsive Design Strategy

- Mobile-first; breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`.
- Touch targets ≥44px; spacing scale; safe-area insets (already used in some places).
- Calendars: keep grid; reduce cell padding on mobile; popover becomes bottom sheet.
- Galleries: 2 columns mobile, 3–4 desktop; lightbox full-screen on mobile.
- Modals: bottom sheet mobile, centered desktop (Dialog already does this).
- Typography fluid via `clamp()`.
- Avoid horizontal scroll; use `overflow-x-auto` only for carousels.
- Test on real devices + Chrome DevTools.

### Files
- All pages; `BottomNav`/`BottomTabBar`; `Dialog`; gallery; calendar.

---

## 9. Recommended Reusable Components

### Refactor existing (keep API, improve internals)
- `AnimatedCard` → add `variant` (default/glass/elevated), `radius`, use tokens.
- `AnimatedButton` → add `variant="success"`, loading spinner already; ensure focus ring.
- `Dialog` → add focus trap, scroll lock (exists), `size` prop, animated exit.
- `Toast`/`ToastContainer` → swipe-to-dismiss optional, progress bar.
- `Badge`/`Chip` → token-based variants incl. status.
- `ImagePreview` → add blur-up placeholder, srcset.

### New components (proposed)
- `AppShell`, `TopNav`, `BottomTabBar`, `PageHeader`, `Breadcrumb`, `Section`, `EmptyState` (illustration + CTA), `StatCard`, `DateCard`, `MemoryCard`, `StatusBadge`, `AvatarGroup`, `Timeline`/`TimelineItem`, `Countdown`, `Lightbox`, `MediaGrid`, `FormField`, `Input`, `Select`, `Textarea`, `Toggle`, `Checkbox`, `Skeleton`/`SkeletonCard`, `Spinner`, `Tooltip`, `Popover`, `Dropdown`, `Pagination` (extract from gallery), `FilterChips`, `SearchBar`, `KebabMenu`.

### Why
- Reduces duplication across ~40 pages; ensures consistency and animation reuse.
- Files: `src/lib/components/ui/*`, `src/lib/components/layout/*`, `src/lib/components/navigation/*`.

### F only.

---

## 10. Proposed Additional Features (clearly separated from existing)

| Feature | Value | Complexity | Backend change? | Priority |
|---|---|---|---|---|
| Relationship timeline (dates + memories chronological) | High emotional value | Medium | No (frontend aggregation) | Phase 4 |
| Anniversary/countdown widget on dashboard | Daily engagement | Low | Optional: store anniversary date in couple settings (or derive from first date) | Phase 4 |
| Shared activity stats (count by type, streak) | Insight/delight | Low | No | Phase 4 |
| Surface date suggestions (service exists) | Personalization | Low | No (already `suggestions/`) | Phase 3/4 |
| Weekly/monthly recap card | Reflection | Low-Medium | No | Phase 4 |
| Date-night roulette (random picker from ideas) | Fun | Low | No | Phase 4 |
| Onboarding tour (first-run hints) | Adoption | Low | No (localStorage flag) | Phase 4 |
| Milestones/badges (e.g. 10th date) | Delight | Low | Optional table for persistence | Phase 4 (optional) |
| User-facing notifications center | Engagement | High | Yes (new table + endpoints) | Phase 5/backlog |
| Seasonal visual themes | Delight | Medium | No | Backlog |
| Real-time partner updates (SSE exists) | Collaboration | Medium | Partial (SSE client exists) | Backlog |

**Recommendation:** Implement timeline, countdown, stats, suggestions surface, recap, roulette, onboarding in Phase 4. Defer notifications center and seasonal themes (higher cost/complexity).

---

## 11. Required Dependencies & Technical Changes

### Dependencies
- **No new runtime dependencies recommended.** Existing `motion`, `lucide-svelte`, Tailwind v4 cover needs.
- Dev tooling (optional): `vitest` + `@testing-library/svelte` for unit tests, `playwright` for e2e, `axe-core` for a11y. Add in Phase 5.
- Keep `marked`, `ical-generator`, etc.

### Technical changes
1. **Token expansion** (`theme.css`, `dark.css`) — add surface levels, status, motion, z-index.
2. **Component refactor** — migrate hardcoded colors to tokens; new components listed in §9.
3. **App shell** — new `AppShell`/`TopNav`/`BottomTabBar`; update `dashboard/+layout.svelte`, `admin/+layout.svelte`.
4. **Route transitions** — enhance view transitions; add per-route animations.
5. **Page refactors** — dashboard, gallery, date detail, plan wizard, etc. (§5).
6. **Skeleton loading states** — new `Skeleton`/`SkeletonCard`; use in lists.
7. **Image optimization** — srcset/sizes, lazy, decoding async, optional blur-up.
8. **Accessibility pass** — focus trap, aria, keyboard, touch targets.
9. **SEO** — per-page meta/OG, sitemap.xml route, robots.txt (exists).
10. **Code organization** — split large pages into components; extract `Pagination`, `FilterChips`.
11. **Performance** — avoid `invalidateAll()` on every upload; targeted invalidation; memoize derived lists.

### Frontend / Backend / DB impact
- Phases 1–4 are **frontend-only** except light server `load` aggregations (dashboard) and optional couple settings field for anniversary.
- No DB schema changes required for the redesign itself. New features in §10 that need persistence (notifications center, milestones) are explicitly marked and deferred.
- API contracts preserved.

---

## 12. Performance, Accessibility & SEO Considerations

### Performance
- Animate only `transform`/`opacity`; use `will-change` sparingly.
- Gate heavy animations (background blobs, floating hearts, confetti) behind `motionPreference.reduced`.
- Lazy-load below-the-fold images; use `decoding="async"`.
- Code-split by route (SvelteKit already); extract heavy components (lightbox, confetti) via dynamic import if needed.
- Avoid layout thrash from `slideFade` absolute positioning; refactor to transform-only.
- Monitor bundle size; keep Motion One tree-shaken.

### Accessibility
- Maintain skip link, focus-visible (already).
- Add focus trap + restore focus in `Dialog`/`Drawer`.
- Replace `confirm()` with `Dialog`.
- ARIA: `aria-live` for toasts/status, `aria-current` for nav, proper roles.
- Keyboard: lightbox arrows/esc (exists), calendar navigation, wizard keyboard.
- Touch targets ≥44px; spacing.
- Color contrast audit in both themes.
- Screen reader testing for key flows.

### SEO
- Per-page `<svelte:head>` title/description/OG/Twitter (landing + public date page priority).
- Add `sitemap.xml` route; keep `robots.txt`.
- Semantic HTML; heading hierarchy.
- No client-only rendering for public pages.

---

## 13. Potential Risks & Compatibility Issues

1. **Large refactor scope** → phased rollout; keep each phase shippable; avoid big-bang.
2. **Svelte 5 runes regressions** → run `svelte-check` after each phase; keep strict typing.
3. **Dark mode leaks** → token audit + visual regression review.
4. **Animation performance on low-end** → reduced-motion + disable heavy effects on mobile optionally.
5. **Admin panel breakage** → restyle only; preserve actions and routes.
6. **View Transitions browser support** → fallback is instant navigation (acceptable).
7. **Image optimization changes** → ensure R2 URLs still work; no URL contract changes.
8. **Hungarian typography** → keep self-hosted latin-ext fonts; test diacritics in new display sizes.
9. **i18n not present** → keep hardcoded Hungarian; no scope creep.
10. **No automated tests currently** → add minimal unit/e2e in Phase 5; manual QA checklist.

---

## 14. Phased Implementation Roadmap

### Phase 1 — Design foundation & architecture (Weeks 1–2)
- Expand design tokens (theme.css, dark.css, base.css).
- Refactor existing UI components to tokens + a11y.
- Build new primitives: `EmptyState`, `Skeleton`, `SkeletonCard`, `Section`, `PageHeader`, `Breadcrumb`, `StatusBadge`.
- Implement `AppShell`/`TopNav`/`BottomTabBar`; wire into dashboard + admin layouts.
- Enhance view transitions + motion tokens usage.
- **Deliverable:** consistent tokenized foundation + new shell; all pages still functional.

### Phase 2 — Core application redesign (Weeks 3–6)
- Landing, auth, create redesign.
- Dashboard redesign (hero next-date card, quick actions, carousels, recent memories, empty states).
- Date detail + edit redesign.
- Memory add redesign.
- Plan wizard + success redesign.
- Calendar + gallery redesign.
- Settings redesign.
- Public date page + SEO.
- **Deliverable:** all core user flows redesigned.

### Phase 3 — Animations & advanced interactions (Weeks 7–8)
- Unified page transitions; staggered reveals.
- Micro-interactions: toggles, checkboxes, calendar, toasts, modals, dropdowns.
- Delightful details: heart bursts, confetti, floating elements.
- Gallery lightbox animation + swipe.
- Drag-and-drop in memory upload (optional).
- Surface date suggestions in UI.
- **Deliverable:** premium motion feel, reduced-motion respected.

### Phase 4 — Additional features & polish (Weeks 9–10)
- Relationship timeline, countdown widget, activity stats, recap card, date-night roulette, onboarding tour.
- Admin panel restyle + responsive tables.
- Changelog polish.
- Empty-state illustrations.
- **Deliverable:** differentiated, memorable product.

### Phase 5 — Testing, optimization & final refinements (Weeks 11–12)
- Accessibility audit (axe, keyboard, screen reader).
- Performance audit (Lighthouse, bundle, images).
- Cross-browser/device QA.
- Dark mode QA.
- Add optional dev tooling (vitest/playwright) + smoke tests.
- Bug fixes + polish.
- **Deliverable:** production-ready release.

### Dependencies between phases
- Phase 2 depends on Phase 1 (tokens/components/shell).
- Phase 3 depends on Phase 2 (screens exist to animate).
- Phase 4 depends on Phase 2/3.
- Phase 5 last.

---

## 15. Testing & Quality-Assurance Strategy

### Automated
- `bun run check` (svelte-check) after every phase — must pass.
- `bun run lint` + prettier — must pass.
- Optional: add `vitest` for store/component unit tests (motionPreference, theme, planner, filters).
- Optional: Playwright smoke tests for auth → create → plan → dashboard → memory → gallery.

### Manual QA checklist
- All routes in light + dark mode.
- Reduced-motion mode: no essential functionality lost; decorative animations disabled.
- Mobile (360px, 390px, 414px), tablet (768px), desktop (1280px, 1440px).
- Keyboard-only navigation for auth, dashboard, calendar, plan wizard, gallery lightbox, dialogs.
- Screen reader spot-check (NVDA/VoiceOver) on auth + dashboard + dialog.
- Performance: Lighthouse ≥90 (Performance/Accessibility/Best Practices/SEO) on landing + dashboard.
- Image loading, upload flow, R2 download URLs.
- Admin flows unchanged functionally.
- Hungarian diacritics render in Instrument Serif at all sizes.

### Regression focus
- Auth/session flows, couple creation, plan submission, status updates, memory + photo upload, gallery lightbox, calendar swipe, theme persistence, reduced-motion persistence.

---

## Summary

Togetherly already has a solid foundation (tokens, motion constants, rune stores, reusable components, R2, view transitions). The redesign should **refactor and elevate**, not rewrite: expand the token layer, build an app shell, redesign core screens around a “next date + memories” narrative, unify animations, polish dark mode and responsive behavior, and add a small set of high-value relationship features (timeline, countdown, stats, suggestions, recap) — all frontend-first, preserving auth/API/db contracts. Phased over ~12 weeks, frontend-only for Phases 1–4, with optional persistence only for later features.

Ready to switch to Code mode to begin Phase 1 when you approve.
