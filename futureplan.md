# Togetherly — Future Plan (Remaining Work & Ideas)

> Status snapshot of the redesign implementation. Completed work is tracked in `REDESIGN_PLAN.md` and git history.

---

## ✅ Completed

### Phase 1 — Design Foundation
- Design tokens (light + dark): layered surfaces, status colors, motion durations, z-index scale.
- Reusable primitives: EmptyState, Skeleton, SkeletonCard, StatusBadge, PageHeader, Section, Breadcrumb, Countdown, ActivityStats, Timeline.
- AnimatedCard variants (default/glass/elevated/subtle).
- App shell: TopNav (desktop) + BottomTabBar (mobile).
- Status color system (idea/planned/completed/cancelled) brand-aligned.

### Phase 2 — Core Application Redesign
- Dashboard: next-date hero card, activity stats, staggered list reveal, EmptyState.
- Date detail: PageHeader, StatusBadge, relationship timeline section.
- Gallery: MediaGrid, Lightbox (animated, keyboard), filters, pagination, bulk selection, page-level drag-and-drop, timeline grouping by date, upload button in header.
- Settings: PageHeader, Breadcrumb, token migration.
- Calendar: PageHeader, Breadcrumb, token migration.
- Memory add: PageHeader, Breadcrumb, global upload queue unification.
- Plan wizard: reworked transitions (vertical fade, fixed height, staggered QuestionCard), token migration, calendar sizing, bottom nav fixed.
- Auth verify: confetti celebration.
- Admin dashboard: token migration.

### Phase 3 — Animations & Advanced Interactions
- Staggered dashboard list reveal.
- Lightbox transitions (fade + popIn), swipe-ready.
- Plan wizard step transitions with direction awareness.
- Gallery drag-and-drop overlay animation.
- Confetti on auth verify and plan success.

### Phase 4 — Additional Features & Polish
- ActivityStats widget (dates/completed/memories).
- Countdown widget.
- Timeline component.
- Bulk selection mode in gallery.
- Retry-all / cancel-all uploads.
- Processing-ready toasts.
- Memory page unification with global upload queue.
- Focus trap in Dialog.
- Sitemap route (SEO).

### Gallery & Upload Redesign
- Phases 1–3: Lightbox, MediaGrid, UploadProgressPill, FilePreviewGrid, UploadStatusBadge, token migration, bulk selection, page-level drag-and-drop, processing toast, timeline grouping, video thumbnail handling.

### Fixes
- Navbar overlap (hero negative margin removal, bottom padding bump).
- Lightbox dark-mode scrim (fixed black).
- Item count indicators on one line.
- Nav/download buttons below filename in lightbox.
- Video playback (fetch transcoded/original URL).
- Upload stall (processQueue calls).
- Rate limiting (10→60/min + retry on 429).
- Calendar sizing iterations.
- Focus trap in Dialog.
- All svelte-check warnings eliminated (0 errors, 0 warnings).
- UploadTrigger FAB removed; entry via gallery + drag-and-drop.
- UploadProgressPill moved left to avoid toast overlap.

---

## 🔲 Remaining from Plan

### High Priority
1. **Landing page** — editorial hero gradient mesh, OG image, per-page metadata.
2. **Auth pages** — OTP input polish, auth/choose restyle.
3. **Create page** — wizard polish (animations, inline validation).
4. **Date edit page** — grouped form sections, sticky save bar.
5. **Public date page** (`/date/[dateId]`) — read-only view + OG metadata.
6. **Changelog** — timeline polish, featured highlight.

### Medium Priority
7. **Admin panel** — restyle remaining pages (couples, participants, dates, memories, logs, settings, notifications, changelog editor) + responsive tables.
8. **Dark mode** — full audit of remaining components for hardcoded light colors.
9. **Accessibility** — keyboard nav on calendar/gallery, screen-reader pass, touch targets.
10. **SEO** — per-page OG/Twitter metadata.

### Lower Priority
11. **Recap card** — weekly/monthly reflection card on dashboard.
12. **Date-night roulette** — random picker from idea-status dates.
13. **Onboarding tour** — first-run hints (localStorage flag).
14. **Milestones/badges** — e.g., 10th date celebration.

### Deferred (needs backend)
15. **Notifications center** — user-facing; requires new table + endpoints.
16. **Seasonal themes** — auto-switch accent palette by season.

### Gallery/Upload Optional (Phase 3/4)
17. Pinch-to-zoom lightbox.
18. Virtualized grid (for >100 items).
19. Blur-up placeholders.
20. Keyboard shortcuts (arrow keys in grid).
21. Camera upload on mobile.

---

## 💡 Additional Ideas (beyond plan)

- **"On this day" memory resurfacing** — surface a memory from a year ago on the dashboard.
- **Couple anniversary countdown** — store anniversary date in couple settings; widget on dashboard.
- **Mood/energy tracking** — simple 1–5 scale per date; chart over time.
- **Shared wishlist** — both partners add date ideas; vote.
- **Weekly recap email** — automated summary of upcoming dates + recent memories.
- **Export memories** — PDF/photo book generation.
- **PWA offline** — cache gallery thumbnails for offline viewing.
- **Partner presence** — SSE-based "partner is viewing" indicator (SSE client exists).
- **Date templates** — save a planned date as a reusable template.
- **Seasonal themes** — auto-switch accent palette by season.

---

## 📊 Current Quality
- `svelte-check`: 0 errors, 0 warnings.
- Production build: passing.
- All commits on `master` branch.
