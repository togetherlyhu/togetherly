# Togetherly Admin — Premium SaaS Overhaul Plan

> Plan Mode only. No files changed. This plan is grounded in the current repository state (SvelteKit 2 + Svelte 5 runes, Tailwind v4, Drizzle/PostgreSQL, R2, Motion, lucide-svelte).

---

## 1. Current Architecture

### Stack

- **Framework:** SvelteKit 2 + Svelte 5 (runes forced globally)
- **Styling:** Tailwind v4 via `@tailwindcss/vite`, CSS variables in `src/lib/styles/*`, self-hosted Geist + Instrument Serif
- **Database:** PostgreSQL + Drizzle ORM; auto-migrate on boot (`hooks.server.ts`)
- **Auth:** Passwordless 6-digit email codes + httpOnly session cookie (30 days)
- **Storage:** Cloudflare R2 via AWS SDK v3
- **Animation:** `motion` 12.42 + Svelte transitions + View Transitions API
- **Icons:** `lucide-svelte`
- **Logging:** Batched `logs` table + `admin_notifications` + SSE broadcast

### Admin authorization today

- `locals.isAdmin = participant.role === 'admin'`
- Admin email is configured by `ADMIN_EMAIL`; matching email is promoted to `role = 'admin'`
- `requireAdmin()` only checks the boolean; there are **no granular permissions or roles**
- Every admin route and admin API endpoint repeats the same `role !== 'admin'` check

### Admin data model already available

- `couples`, `participants`, `dates`, `memories`, `photos`, `files`, `upload_sessions`
- `logs`, `admin_notifications`, `changelog_entries`, `changelog_reads`, `app_settings`
- `couple_preferences`, `sessions`, `verification_codes`

### Existing admin capabilities

- Dashboard with 4 entity counts + 4 log widgets + recent activity
- Couples list/detail, update display name, cascade delete
- Participants list/detail, role update (`admin`/`member`), cascade delete
- Dates list/detail, delete
- Memories list/detail, update rating/notes/favorite moment, delete
- Files list with filters, cursor pagination, drawer detail, soft/permanent delete, storage/processing stats
- Logs query with filters, cursor pagination, resolve action, related logs
- Notifications list with read/read-all/delete via SSE
- Changelog CRUD, bulk publish/delete
- Settings: app settings, per-couple overrides, maintenance mode

### Existing reusable admin-relevant UI

- `AnimatedCard`, `AnimatedButton`, `Dialog`, `Drawer`, `Badge`, `SearchInput`, `FilterDropdown`, `Chip`, `IconButton`, `ImagePreview`, `Skeleton`, `SkeletonCard`, `EmptyState`, `PageHeader`, `Breadcrumb`, `Section`, `StatusBadge`, `Timeline`, `Countdown`, `ActivityStats`
- Stores: `theme`, `motionPreference`, `toast`, `adminNotificationStore`

---

## 2. Existing Admin Route Inventory

| Route                                 | Purpose                                        | Status                                   |
| ------------------------------------- | ---------------------------------------------- | ---------------------------------------- |
| `/admin`                              | Dashboard KPIs + recent activity + log widgets | Exists, needs premium redesign           |
| `/admin/couples`                      | Couple list with counts                        | Exists, needs pagination/search redesign |
| `/admin/couples/[coupleId]`           | Couple detail + members + dates                | Exists, needs tabs/sections              |
| `/admin/participants`                 | User list                                      | Exists, needs filters/bulk actions       |
| `/admin/participants/[participantId]` | User detail + sessions + role                  | Exists, needs richer sections            |
| `/admin/dates`                        | Date list                                      | Exists                                   |
| `/admin/dates/[dateId]`               | Date detail + memories                         | Exists                                   |
| `/admin/dates/[dateId]/edit`          | Date edit                                      | Exists                                   |
| `/admin/memories`                     | Memory list                                    | Exists                                   |
| `/admin/memories/[memoryId]`          | Memory detail/edit                             | Exists                                   |
| `/admin/files`                        | File/media management                          | Exists, most advanced                    |
| `/admin/logs`                         | Audit/system log explorer                      | Exists                                   |
| `/admin/notifications`                | Admin notification center                      | Exists                                   |
| `/admin/changelog`                    | Changelog management                           | Exists                                   |
| `/admin/changelog/new`                | Create entry                                   | Exists                                   |
| `/admin/changelog/[entryId]`          | View entry                                     | Exists                                   |
| `/admin/changelog/[entryId]/edit`     | Edit entry                                     | Exists                                   |
| `/admin/settings`                     | App + per-couple settings                      | Exists                                   |
| `/api/admin/notifications/*`          | Notification read/delete API                   | Exists                                   |
| `/api/admin/cleanup`                  | Run cleanup jobs                               | Exists                                   |
| `/api/health`                         | DB health                                      | Exists                                   |

**Gaps vs. the requested overhaul**

- No global admin search or command palette
- No keyboard shortcuts
- No analytics dashboard or dedicated analytics route
- No system-health page beyond `/api/health`
- No granular roles/permissions
- No bulk user/couple operations
- No invitations-specific management view (only implicit via `verification_codes`)
- No comments entity/table (not implemented anywhere in the app)
- No announcements separate from changelog
- Several pages still use hardcoded colors, inconsistent table styles, or N+1 queries

---

## 3. Design Direction — Premium Dark SaaS

Keep the existing token foundation and expand it consistently. Do not replace it with a new styling framework.

### Visual language

- Deep layered surfaces (`surface-0` page, `surface-1` cards, `surface-2` elevated, `surface-3` overlays)
- Neutral warm-gray typography, high contrast in both themes
- Togetherly pink (`#e8749e`, `#d1487c`) used selectively for accents, selected nav, badges, brand moments
- Status colors via semantic tokens: success/warning/danger/info
- Restrained borders, subtle shadows, no decorative clutter

### Typography

- Page titles: serif, 1.5–1.75rem
- Section headings: sans, 1.125–1.25rem, semibold
- Body: Geist, 0.875–1rem
- IDs, hashes, technical values: monospace
- Tabular numerals for all statistics

### Component standardization

Standardize every admin component with consistent hover/focus/active/disabled/loading states:

- Buttons, inputs, selects, dropdowns, tooltips, dialogs, drawers, cards, tables, badges, tabs, breadcrumbs, notifications, empty/loading/error states, confirmation dialogs

### Immediate cleanup targets

- `src/routes/admin/files/+page.svelte` still uses hardcoded `#3b82f6`, `#22c55e`, `#a855f7`, `#ef4444`, `#f59e0b`
- Mixed table styles: `admin-table` differs between participants and files
- `text-dim` references should be normalized to `text-muted`

---

## 4. New Information Architecture

### Proposed sidebar groups

**Overview**

- Dashboard
- Analytics

**Management**

- Users (currently Participants)
- Couples
- Invitations (new filtered/derived view)
- Date boards (currently Dates)
- Memories
- Files & media

**Insights**

- User activity
- Platform statistics

**Communications**

- Notification center
- Changelog / announcements

**Administration**

- Admin users & roles
- Audit logs
- System health
- Settings

### Navigation rules

- No duplicate routes: keep existing routes, rename labels only where needed
- Add breadcrumbs on all detail/edit pages
- Collapsible desktop sidebar with tooltips when collapsed
- Mobile drawer with overlay and focus management
- Active route indicator with animated transition
- Profile/account actions at sidebar bottom

### Responsive behavior

- Desktop: persistent collapsible sidebar + sticky top bar
- Tablet: compact sidebar or top navigation + efficient grids
- Mobile: drawer navigation, tables become scrollable or card-based, dialogs become bottom sheets, no horizontal page overflow

---

## 5. Feature Breakdown

### A. Dashboard — command center

**Status:** partially exists; needs extension

- **Existing:** 4 counts, 4 log widgets, recent activity, quick links
- **Redesign:** KPI cards with current value + previous-period comparison only where data supports it
- **Add:** user growth/engagement charts, recent registrations, recent couples, pending invitations, system status summary, alerts
- **Backend:** optimized aggregation queries; avoid N+1; cache expensive aggregates for 30–60 seconds

### B. Users

**Status:** exists; needs redesign + extension

- **Existing:** list, detail, sessions, role change, delete
- **Add:** search, sorting, filters, pagination, bulk selection, bulk status actions, export, column visibility, richer detail tabs
- **Preserve:** cascade delete, session visibility, role change audit logging

### C. Couples

**Status:** exists; needs redesign + extension

- **Existing:** list, detail, members, dates, name update, delete
- **Add:** search, filters, pagination, tabs for shared content/date boards/memories/comments if available, administrative history
- **Security:** ensure couple-scoped data cannot be cross-accessed; validate all mutations server-side

### D. Invitations

**Status:** partially exists via `verification_codes`

- **Add:** lightweight invitations view showing pending/used/expired codes, resend where safe, status filters
- **Backend:** query `verification_codes` with participant joins; no new table needed initially

### E. Date boards / activities

**Status:** exists

- **Redesign:** list filters, sorting, pagination, detail page tabs, edit page grouping
- **Preserve:** all date fields, ICS, status semantics

### F. Memories & files

**Status:** exists and advanced

- **Redesign:** unify table/card styling, token migration, responsive media grid
- **Preserve:** upload pipeline, processing, soft delete, trash cleanup, R2 URLs

### G. Global search

**Status:** requires new backend + frontend

- **Add:** debounced search across users, couples, dates, memories, files, changelog entries, admin resources
- **Security:** enforce admin permission and never return unauthorized data
- **Performance:** indexed queries, limit per category, aggregate endpoint

### H. Command palette (`Ctrl/Cmd + K`)

**Status:** requires new frontend (backend search reusable)

- **Add:** navigation, entity search, quick actions, theme switch, recent resources
- **Accessibility:** keyboard-first, focus trap, escape close, ARIA roles

### I. Analytics

**Status:** requires new backend aggregation + frontend

- **Add:** user registration trends, active users, couple creation, invitation acceptance, content creation, media storage, email delivery stats if tracked
- **Constraint:** only show metrics supported by existing data; clearly distinguish unavailable from zero

### J. Audit logs

**Status:** exists; needs UI enhancement

- **Existing:** `logs`, query filters, resolve, related logs
- **Enhance:** better filters, entity filter, administrator filter, request timeline, export, immutable record handling
- **Security:** no delete/edit endpoints; redact sensitive metadata

### K. System health

**Status:** partially exists

- **Existing:** `/api/health`, cleanup jobs, R2 client
- **Add:** dedicated page showing DB, R2, processing queue, cleanup results, error rates, recent incidents
- **Constraint:** no fabricated status; if a check does not exist, implement it securely

### L. Notification center

**Status:** exists; needs enhancement

- **Existing:** SSE, read/read-all/delete, drawer/page
- **Enhance:** categories, severity filters, direct navigation, browser notification permission UX, history

### M. Bulk actions

**Status:** partially exists in gallery/changelog

- **Add:** users/couples selection, supported status actions, export, confirmation dialogs, partial-failure reporting
- **Backend:** transaction-safe operations where applicable

### N. Roles & permissions

**Status:** requires new backend + DB

- **Add:** super admin, admin, moderator, support, read-only roles with granular permissions
- **Security:** server-side enforcement, route/API protection, audit logging, no privilege escalation, migration that preserves existing admin

### O. Announcements/changelog

**Status:** exists

- **Enhance:** drafts, publish/unpublish, featured, scheduling only if infrastructure supports it, localization-aware labels
- **Preserve:** existing changelog public routes and read tracking

### P. Settings

**Status:** exists

- **Enhance:** grouped categories, validation, secret redaction, audit logging, consequences explanation
- **Preserve:** app settings and per-couple overrides

### Q. Animations & micro-interactions

**Status:** foundation exists

- **Add:** consistent page transitions, sidebar animation, card hover, chart animation, dialog/drawer transitions, button press/loading, table row interactions, notification toasts
- **Performance:** transform/opacity only, respect `prefers-reduced-motion`

### R. Theme support

**Status:** exists

- **Enhance:** ensure all admin components are token-based, no hardcoded colors, smooth transition, no theme flash

---

## 6. Technical Architecture

### Frontend

- Keep SvelteKit route structure; improve server `load` functions
- Introduce shared admin table/card/list primitives instead of per-page table CSS
- Add:
  - `CommandPalette.svelte`
  - `GlobalSearch.svelte`
  - `AdminSidebar.svelte` (collapsible)
  - `AdminTopBar.svelte`
  - `DataTable.svelte` or shared table styles
  - `MetricCard.svelte`
  - `ChartCard.svelte`
  - `PermissionGuard.svelte` (UI only; never sole enforcement)
- Use existing `motion` for complex transitions; Svelte transitions for simple enter/leave

### Backend

- Add permission helper: `requirePermission(locals, permission)`
- Add admin search endpoint: `/api/admin/search`
- Add analytics aggregation service: `src/lib/server/services/adminAnalytics.ts`
- Add system health service: `src/lib/server/services/systemHealth.ts`
- Optimize N+1 queries in couples, participants, dates, memories lists using joins/aggregations
- Add caching for expensive dashboard aggregates

### Database changes

Required for RBAC:

- `admin_roles` (`id`, `name`, `permissions` jsonb, `createdAt`, `updatedAt`)
- `participant_admin_roles` (`participantId`, `roleId`)
- Migration seeds a `super_admin` role with all permissions and assigns it to every existing `role = 'admin'` participant

Optional/justified later:

- Audit target columns (`targetType`, `targetId`) if richer audit filtering is needed; otherwise keep metadata
- Analytics snapshots table only if aggregation becomes expensive

No destructive migrations. Preserve all existing relationships and data.

### Dependencies

- No new runtime dependencies recommended
- Optional dev tooling only: Vitest/Playwright/axe if maintainers want automated tests

---

## 7. Security Strategy

### Authentication

- Preserve existing email-code + session flow
- Preserve `ADMIN_EMAIL` auto-promotion for backward compatibility
- Add admin role assignment only by super admin

### Authorization

- Server-side enforcement on every admin route and API endpoint
- Permission-aware UI, but UI hiding is never authorization
- Granular permissions:
  - `users.view`, `users.edit`, `users.suspend`
  - `couples.view`, `couples.manage`
  - `content.view`, `content.moderate`
  - `analytics.view`
  - `audit.view`
  - `notifications.manage`
  - `system.view`
  - `settings.manage`
  - `admins.manage`
- Prevent privilege escalation: only super admin can grant admin permissions
- Prevent primary admin lockout: migration and role changes must preserve at least one super admin

### Data protection

- Never expose passwords, tokens, secrets, or private couple data
- Redact sensitive values in logs/metadata
- Admin endpoints remain inaccessible to ordinary users
- CSRF/session protections remain as-is unless review finds gaps

### Audit integrity

- Audit logs are append-only through normal admin functionality
- Only resolution status can change; no delete endpoint
- Sensitive values redacted before persistence

---

## 8. Animation Strategy

Use existing infrastructure:

- `motion` for complex transitions and gestures
- Svelte transitions for simple enter/leave
- View Transitions API for route changes
- Shared easings/durations from `src/lib/motion/*`

### Patterns

- Sidebar collapse/expand: transform/opacity, 200–260ms
- Cards: subtle hover elevation, border/shadow transition
- Tables: row hover, selection feedback, skeleton loading
- Dialogs/drawers: backdrop fade + content pop/slide, focus management
- Charts: smooth initial render, animated data transitions
- Notifications: toast entrance/dismissal, status transitions
- Buttons: hover, press, loading spinner, success/error feedback

### Accessibility/performance

- Respect `motionPreference.reduced` and CSS reduced-motion guard
- Animate only transform/opacity
- Avoid animating all elements simultaneously
- Keep interactions non-blocking

---

## 9. Responsive Strategy

- Mobile-first layouts
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`
- Touch targets ≥ 44px
- Safe-area insets where needed
- Tables: horizontal scroll on tablet, card/list layout on mobile
- Drawers/dialogs become bottom sheets on small screens
- Charts resize responsively with clear empty states
- No horizontal page overflow

---

## 10. Testing Strategy

### Functional

- All admin routes load with admin session
- Navigation, search, command palette, detail pages, CRUD actions
- Filters, pagination, sorting, bulk actions
- Theme switching, reduced motion, keyboard shortcuts

### Security

- Non-admin receives 403/redirect
- API permission enforcement
- Role boundaries
- Sensitive data not exposed
- Destructive operations require confirmation and authorization

### UI

- Desktop/tablet/mobile layouts
- Dark/light themes
- Hover/focus/loading/empty/error states

### Performance

- `svelte-check` and lint pass
- No N+1 regressions
- Dashboard and large tables remain responsive
- Search responsiveness under debounce

### Regression focus

- Auth/session flow
- Couple/participant cascade deletes
- File upload/processing/trash
- Log resolution and notifications
- Changelog publishing

---

## 11. Migration Strategy

1. Add RBAC tables without changing existing admin access
2. Seed `super_admin` role and assign all current admins
3. Update `requireAdmin` callers to `requirePermission` incrementally
4. Keep `role = 'admin'` as backward-compatible flag during transition
5. Optimize queries without changing route contracts
6. Preserve all existing data and relationships
7. Document rollback: revert code + drop new tables if needed; no destructive changes to existing tables

---

## 12. Implementation Phases

### Phase 1 — Security + performance baseline

- Add RBAC tables and migration
- Implement permission helper and protect one vertical slice
- Optimize N+1 queries in couples/participants/dates/memories
- Normalize table styles/tokens in files and participants pages

### Phase 2 — Layout + navigation

- Collapsible sidebar, mobile drawer, top bar, breadcrumbs
- Command palette scaffold
- Global search backend endpoint

### Phase 3 — Core admin pages

- Dashboard KPI redesign + charts
- Users and couples list/detail redesign
- Date boards and memories redesign
- Invitations view

### Phase 4 — Advanced administration

- Analytics page
- Audit log enhancements
- Notification center enhancements
- Bulk actions
- System health page

### Phase 5 — Operations

- Settings redesign
- Announcements/changelog polish
- Admin users/roles management

### Phase 6 — Polish

- Animations/micro-interactions
- Keyboard shortcuts
- Responsive refinements
- Accessibility pass
- Dark/light audit

### Phase 7 — Validation

- Functional, security, UI, performance QA
- Documentation

---

## 13. Risk Assessment

| Risk                                 | Mitigation                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| Admin breakage during RBAC migration | Preserve `role = 'admin'`, seed super admin, incremental enforcement              |
| N+1 query regressions                | Add joins/aggregations, verify with logs                                          |
| Dark mode leaks                      | Token audit + visual QA                                                           |
| Animation performance                | Reduced motion, transform/opacity only                                            |
| Mobile table usability               | Card/scroll patterns, QA at 360–414px                                             |
| Scope creep                          | Keep comments/notifications center user-facing features deferred unless requested |
| Missing infrastructure for metrics   | Clearly mark unavailable metrics; implement health checks only where real         |

---

## 14. Acceptance Criteria

The overhaul is complete when:

- Every admin route uses the shared tokenized design system
- No hardcoded status colors remain in admin pages
- Sidebar navigation is grouped, collapsible, responsive, and accessible
- Dashboard provides accurate KPIs and charts with time ranges
- Users, couples, date boards, memories, files, logs, notifications, changelog, settings are redesigned and functional
- Global search and command palette work keyboard-first
- Granular permissions are enforced server-side
- Audit logs are searchable and tamper-resistant through normal UI
- System health reflects real backend checks
- Dark/light themes have correct contrast
- Reduced motion is respected
- `svelte-check` and lint pass
- No public-facing functionality or business logic regressed

---

## Open Clarifications Needed

1. Should the admin role model be implemented now, or should the first release remain single-admin (`ADMIN_EMAIL`) with RBAC deferred?
2. Are there existing email-delivery metrics to surface, or should communication analytics be limited to notification/log counts?
3. Is there any real "comments" feature in the product roadmap? The current schema has no comments table, so it is not included.
4. What retention period is desired for audit logs and admin notifications?
5. Should invitations be a separate admin page, or a filtered view within Users? The current data source is `verification_codes`.

If you approve this direction, the next step is to implement Phase 1 in Code mode, starting with RBAC migration and query optimization.
