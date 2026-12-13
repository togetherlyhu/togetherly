# Togetherly Product Redesign — Repository Audit and Implementation Plan

## Audit findings

### Existing destinations and data

- The authenticated layout is `src/routes/dashboard/+layout.svelte`. It uses `TopNav` and `BottomTabBar`; the older `BottomNav` component is not used by this layout.
- Current primary links are the dashboard, calendar, gallery, and date-planning wizard. There is no permanent Together destination or planning overview.
- `/dashboard` currently renders the welcome/profile area, aggregate counts, next date, the full seasonal Christmas experience, filters, and the complete date list.
- Dates and ideas already share the `dates` table. Its existing statuses are `idea`, `planned`, `completed`, and `cancelled`; detail and status-change routes already exist.
- `/dashboard/calendar` is the current calendar. `/plan` is the existing date-creation wizard. `/dashboard/dates/[dateId]` is the canonical detail and memory destination.
- Gallery uploads use the existing shared `files` pipeline and R2 URLs. `memories` belong to dates and `photos` belong to memories. There is no album model or standalone memory timeline route.
- Christmas gifts, wishes, challenges, letters, tree state, advent progress, and content currently use `christmas_*` tables and authenticated API routes. There is no separate permanent feature model or event-association field to distinguish seasonal records.
- `christmas_trees` and advent progress include a year, but advent content itself has no year/version field. The archive route added in this implementation summarizes saved tree/advent progress records without presenting unversioned content as historical.
- There is no shared user activity-event table. `/api/events` is an admin-only log stream, not a couple activity feed.
- Plus entitlements are already enforced through `hasPlusAccess`/`canAccessFeature`; the existing configured Plus features are in `src/lib/server/services/entitlements.ts`.
- Theme tokens and a global light/dark theme store already exist. The seasonal experience uses scoped dark-theme overrides; snowfall now uses theme-aware contrast, initializes responsively after mount, and fairy-light animation respects reduced-motion preference.
- No locale preference, translation catalog, or i18n package exists in the repository. Existing product copy is predominantly hardcoded Hungarian. The supported-language list referenced by the specification therefore cannot be verified from code.

### Preservation constraints

- Keep `/dashboard/calendar`, `/dashboard/gallery`, `/dashboard/dates/[dateId]`, and `/plan` functional and linkable.
- Keep dates and ideas in their existing shared model; do not create a second planning system.
- Keep gallery uploads and memory ownership on the existing file/memory pipeline.
- Do not create a second wishlist, gift, letter, or challenge implementation before deciding how existing `christmas_*` records become permanent shared data.
- Do not add album, activity-feed, seasonal-classification, or archive schema until the relevant user workflow and backward-compatible migration are specified.
- Do not expand Plus entitlements beyond the existing configuration.

## Incremental implementation plan

### Phase 1 — Navigation and route foundation

1. Change primary navigation to Kezdőlap, Közös tervek, Galéria, and Együtt on desktop and mobile.
2. Keep Settings, Plus, theme, logout, and Admin in their existing account/overflow access points.
3. Add a Közös tervek overview that uses existing date records, with links to the current calendar, ideas, completed activities, and `/plan`.
4. Add an Együtt destination that reuses current shared capabilities rather than duplicating their APIs.
5. Preserve old URLs and route behavior.

### Phase 2 — Compact homepage

1. Keep individual names and avatars; make a shared couple name optional.
2. Replace the full date list and embedded Christmas experience with compact feature launchers and previews.
3. Reuse existing upcoming dates, memories/files, and seasonal state.
4. Do not invent a persistent activity feed. If useful, build a small server-side preview from verifiable existing records; document which event types have no reliable attribution.

### Phase 3 — Planning and gallery improvements

1. Treat ideas, planned dates, and completed dates as views of existing date statuses.
2. Keep the existing calendar and detail routes as canonical views.
3. Audit the date creation/edit flow before implementing idea conversion; preserve every supported date field.
4. Keep gallery as the canonical media collection. Defer albums until an appropriate ownership-safe model is designed.

### Phase 4 — Permanent Together and seasonal integration

1. Audit Christmas API authorization and existing data before generalizing the gift/challenge/wishlist/letter features.
2. Reuse existing logic where possible; use a backward-compatible migration only if a permanent event classification or shared model is necessary.
3. Move the full Christmas experience out of the homepage into its seasonal destination; retain a compact seasonal entry point.
4. Add year-scoped archive access without making archived content mutable.

### Phase 5 — Design, localization, and verification

1. Audit all new navigation and hub states in light/dark themes and at desktop, tablet, and mobile widths.
2. Fix snowfall theme contrast, server rendering, pointer interaction, and reduced-motion behavior.
3. Confirm the supported locale list and localization convention before adding translated UI. Until then, do not claim multi-locale acceptance.
4. Verify existing authorization, Plus enforcement, uploads, date status behavior, and preservation of historical data.
5. Run typecheck, lint, focused tests, existing tests, and Playwright visual checks.

## Current status

### Implemented

- Desktop and mobile primary navigation now use Kezdőlap, Közös tervek, Galéria, and Együtt. Existing calendar, gallery, detail, and `/plan` URLs remain available.
- Közös tervek filters the existing shared `dates` records into upcoming, idea, completed, and all views, and links to the existing calendar and planner.
- The dashboard is now a compact hub with identity, upcoming program, status counts, feature launchers, a recent media preview, and a short activity preview.
- The activity preview is derived from existing date creation and media upload records. It does not claim to include status changes because those events are not historically recorded.
- Együtt reuses the existing authenticated gifts, challenges, wishlists, and letters APIs. The full seasonal experience is a separate view, and past-year tree/advent progress is shown in a read-only archive route.
- The tree API rejects edits to years other than the current year. No new business tables or migrations were added for the redesign.
- Snowfall no longer reads `window` during SSR; its count responds to viewport changes, particle contrast follows theme, and seasonal decorative animations follow reduced-motion settings.
- The product audit and this implementation plan are recorded here.

### Remaining constraints

- The archive can report saved tree state and per-participant opened-window counts, but cannot reconstruct historical advent text because content has no year/version association.
- The repository has no localization setup or verified supported-language list. New screens follow the current Hungarian-only UI convention; multi-locale acceptance needs a product-defined locale list and localization approach.
- There is no album workflow or persistent activity-event model. Albums remain deferred, and the dashboard activity preview deliberately avoids inventing events or actors.
- Run the complete repository lint separately from targeted lint: its Prettier check currently reports 35 unrelated pre-existing files.
