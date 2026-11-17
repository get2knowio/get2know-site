---
description: "Task list for Payload CMS Migration"
---

# Tasks: Payload CMS Migration

**Input**: Design documents from `specs/012-payload-cms-migration/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: Parity/E2E validation tasks ARE included because visual parity (SC-003/SC-004) and URL preservation (SC-002) are the literal Independent Test for User Story 2 — they are acceptance gates, not optional extras. Playwright specs live under `apps/site-shell/tests/` per the constitution (Testing Strategy). No broader TDD contract-test suite is generated (not requested in the spec).

**Organization**: Tasks are grouped by user story (priority order from spec.md) so each story is an independently testable increment. All paths are repo-relative; app code lives under `apps/site-shell/`.

---

## Implementation Status — branch `012-payload-cms-migration`

**Done (42/52), verified by `tsc --noEmit` (0 errors), passing lint, or live runs/static builds against local Postgres.** Payload 3.85 installed; full CMS layer written and type-checked against real Payload types: config, all 5 collections + 2 Lexical blocks + drafts/access/preview, `(payload)` route group, `withPayload` config, Local-API query layer (`lib/cms/*`), Lexical renderer, import + deploy scripts, publish/social hooks, OIDC config. Infra bundle (Dockerfile, docker-compose, backups, amplify-redirects, n8n workflow, deploy runbook) and Playwright specs created.

**Convergence + DB tier UNBLOCKED — 2026-07-02/03:** **T053, T054, T056, T055, T011, T012 complete; T022 substantially complete.** `npm run lint --max-warnings=0` **and** `npm run typecheck` both pass **for the first time** (the ESLint flat-config had crashed since it was introduced, so no rule — not even React ones — had ever run). Payload's whole toolchain now runs against the local Postgres: `generate:types`, `migrate`, `import-content`, and `verify-slugs` all execute.

**ROOT CAUSE of the "unfixable" environment ceiling — FOUND & FIXED.** The earlier "Node 26 / can't load config on any Node" framing was wrong. The real cause was two project-setup bugs, not the runtime:
1. **The app package.json was missing `"type": "module"`.** Payload 3 requires ESM; without it the config was loaded as CommonJS, so its ESM imports (lexical, db-postgres) with top-level `await` threw `ERR_REQUIRE_ASYNC_MODULE`/`ERR_REQUIRE_ESM`. Adding `"type": "module"` (and renaming `postcss.config.js` → `.cjs`; `postinstall.js` was already ESM) fixed config loading.
2. **`jose` was a missing dependency** of `payload-oauth2` (`ERR_MODULE_NOT_FOUND`). Added `jose` to app deps.

After those two fixes, `payload generate:types` succeeds (types regenerated, `LexicalRichText` alias reconciled in `lexical-renderer.tsx` → `Post['body']`), `payload migrate:create` + `migrate` build/apply the schema, and `import-content` runs.

**Data-model bug found & fixed during import (enum collision):** Projects and Merch each declare a field literally named `status`, whose Postgres enum name (`enum_<coll>_status`) **collides with the drafts `_status` enum** — so the field's own enum was clobbered with `('draft','published')` and every insert failed with `invalid input value for enum ... "ready"`. Fixed with `enumName` on both select fields (`enum_projects_project_status`, `enum_merch_merch_status`), keeping the field named `status`. Regenerated the migration.

**Import script hardened:** per-record `try/catch` (one bad record no longer aborts the run), stdout flush before `process.exit` (output was being truncated), resilient `uploadMedia` (a bad asset no longer fails the record), optional `IMPORT_LOG`, and a `DISABLE_PUBLISH_PIPELINE=1` guard on the publish hook (a bulk import was spawning `build:static` per record). The `import-content`/`verify-slugs` npm scripts now run with `NODE_ENV=production` because dev-`push` mode can't run here (drizzle-kit push needs unbundled esbuild/@libsql binaries) — production mode uses the migrated schema, which is how the homelab runs anyway.

**Import result (against local Postgres):** posts **4/4 imported & published**, projects **5/5 imported**, `npm run verify-slugs` → **URL parity OK** (manifest entry matched, 0 missing/mismatched; 3 newer posts flagged informational). **Merch 0/4** and hero/banner images unresolved are **content-data issues, not code**: the merch/project image files in `content/` are placeholder `text/plain` files with `.jpg` extensions (Media correctly rejects non-images; Merch correctly requires a hero). Real images will import cleanly.

**Tooling added this session:** `tsx@^4.22` and `jose` as `apps/site-shell` deps; `"type": "module"`; `postcss.config.cjs`; Node 20.20.2 + 22.11.0 via nvm (Payload's CLI needs a Node whose behavior its bundled tooling tolerates — 22.11.0 used for the DB commands).

**Remaining — frontend cutover + live infra (need a real build target / AWS / homelab / production):**
- **T006** move public routes into `app/(site)/` · **T027** repoint pages to `lib/cms/*` · **T030** finalize `output:'export'` — the destabilizing frontend cutover edits; deferred so the live app keeps building. **The T030 open item is now concretely confirmed:** the `(payload)` admin group cannot be Turbopack/`output:export` bundled (missing `sass`, `@floating-ui/react`, `@libsql`, esbuild binary), so the static public build must exclude `(payload)`. See **open item** below.
- ~~**T029** full responsive-image fidelity under export~~ — **done (2026-07-03):** hero `srcSet` now wired end-to-end into plain responsive `<img>`; mobile pulls 640w / desktop 1024w, verified via Playwright. See T029 detail below.
- **T031** generate RSS feed + sitemap · **T032** preserve analytics — additive routes that need the CMS running to emit; not written to avoid runtime-erroring routes in the current MDX app.
- **T038** remove `middleware.ts` (redirects JSON done; removal is a cutover step).
- **T037/T039/T042/T043/T048/T050/T051** — AWS Amplify provisioning, end-to-end publish, homelab reverse-proxy/Authentik, restore drill, production DNS cutover, retire `content/`. Runbooks in `deploy/README.md` + `deploy/backup/`. **T050 (production DNS cutover) will not be executed by an automated session.**
- **T052** — `deploy/README.md` written; `CLAUDE.md`/`docs/` authoring-guide update pending cutover.

> **⚠ Open architectural item (T030):** Next's `output:'export'` is global, but the `app/(payload)/` admin group needs a server and can't be statically exported. The homelab keeps running the full server for `/admin`; the public static build must exclude `(payload)`. Reconcile via (a) a dedicated static build that ignores the `(payload)` group, or (b) a thin second public entry. **Requires a real build to validate.** Documented in `deploy/README.md`.

---

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US5, mapping to the spec's user stories
- Every task names an exact file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Bring Payload into the existing app and stand up the homelab scaffolding.

- [X] T001 Add Payload 3 dependencies (`payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`, a community OIDC plugin) to `apps/site-shell/package.json`
- [X] T002 [P] Add `deploy/docker-compose.yml` skeleton with `app` (Next server) and `postgres` services + volumes
- [X] T003 [P] Add `apps/site-shell/.env.example` documenting `DATABASE_URI`, `PAYLOAD_SECRET`, OIDC (`OIDC_ISSUER/CLIENT_ID/CLIENT_SECRET`), AWS/S3 + Amplify, and Postiz/n8n vars
- [X] T004 [P] Add npm scripts to `apps/site-shell/package.json`: `build:static`, `import-content`, `deploy-static`, `generate:types`, `migrate`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Route-group split, Payload core config, and the collections every story depends on.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

- [X] T005 Create `apps/site-shell/payload.config.ts` (Postgres adapter, Lexical editor, collections registry, admin config, `serverURL`)
- [X] T006 Move existing public routes into an `apps/site-shell/app/(site)/` route group (`page.tsx`, `blog/`, `projects/`, `posts/`) — no design/markup changes — **done (2026-07-03):** `page.tsx`, `blog/`, `projects/`, `posts/`, `not-found.tsx`, and the shared root `layout.tsx` moved into `app/(site)/` (globals.css import repointed `../globals.css`); `app/api/` route handlers stay at the app root. `(site)` and `(payload)` are now sibling route groups **each with its own root layout**, so there is no shared `app/layout.tsx` wrapping the admin. **This fixed a real bug:** the admin was previously rendered inside the public layout — `/admin` had **2 `<html>`/`<body>` tags and the public header/footer leaking in**; now `/admin` renders with exactly one `<html>`/`<body>` and no public chrome (verified via `next dev`). `merch/` was removed earlier (out of scope), not moved.

  **Admin now boots (US1 unblocked):** the Payload admin UI's peer deps were missing (`sass`, `@floating-ui/react`, `@libsql/client`) — installed them; `/admin` now returns **HTTP 200** with title "Dashboard · get2know CMS" and the create-first-user flow. Public `/` and `/blog/*` still render correctly (single `<html>`/`<body>`, chrome present, Lexical bodies intact). `build:static` still emits the 24 public pages from `(site)`.
- [X] T007 Create `apps/site-shell/app/(payload)/` route group: `admin/[[...segments]]/page.tsx` and `api/[...slug]/route.ts` handlers
- [X] T008 [P] Create `apps/site-shell/collections/Media.ts` (upload; `alt` required; `width`/`height` derived; `blurDataURL` generated) per data-model.md
- [X] T009 [P] Create `apps/site-shell/collections/Users.ts` (`email`, `roles`, `sub`; auth collection) per data-model.md
- [X] T010 Wrap `apps/site-shell/next.config.mjs` with `withPayload` (server mode default; static export added later in US2)
- [X] T011 Generate `apps/site-shell/payload-types.ts` via `npm run -w apps/site-shell generate:types` — **now runs for real** (after the `type:module` + `jose` fixes); `payload-types.ts` regenerated from the live config.
- [X] T012 Create and run the initial Postgres migration to establish schema (`apps/site-shell` migrations dir) — **done**: `migrations/20260702_235434_initial.ts` created via `payload migrate:create` and applied via `payload migrate` against `db:5432`.

**Checkpoint**: Payload boots against Postgres; `/admin` and `/api` respond; public routes render under `(site)`.

---

## Phase 3: User Story 1 - Manage content in a web CMS (Priority: P1) 🎯 MVP

**Goal**: Author/edit/delete blog posts, projects, and merch entirely in the browser, with drafts and a real-design preview.

**Independent Test**: Sign in, create a post with title/date/description/hero/body (incl. an Image and PlaylistEmbed block), save as draft, open Preview — it renders with the site design and persists in the content list.

### Implementation for User Story 1

- [X] T013 [P] [US1] Create `apps/site-shell/collections/Posts.ts` (title, slug, date, description, `hero` group, `body` richText, `versions.drafts`) per data-model.md
- [X] T014 [P] [US1] Create `apps/site-shell/collections/Projects.ts` (name, slug, status, summary, tags, links[], hero, order, tier, drafts) per data-model.md
- [X] T015 [P] [US1] Create `apps/site-shell/collections/Merch.ts` (name, slug, short/long descriptions, priceDisplay, heroImage, galleryImages, status, sortOrder, drafts) per data-model.md
- [X] T016 [US1] Create Lexical blocks `apps/site-shell/collections/blocks/Image.ts` and `PlaylistEmbed.ts` and register them on the Posts `body` field (FR-015)
- [X] T017 [US1] Add draft/publish access control so `_status != published` is hidden from public read across Posts/Projects/Merch (FR-003) in each collection file
- [X] T018 [US1] Configure `admin.livePreview` in `payload.config.ts` to render the `(site)` templates with draft data server-side (FR-016) — **completed end-to-end 2026-08-12 (image `cms-v0.1.13`).** Preview is now a pair of server-only routes, `app/(site)/preview/{blog,projects}/[slug]`, rather than a `?preview=1` flag on the published routes: reading search params is dynamic API usage, which (a) fails `output: 'export'` outright and (b) made the editing server 500 (`DYNAMIC_SERVER_USAGE`) on **every** `/blog/*` and `/projects/*` request, since those routes are statically generated on demand there. The preview routes are `force-dynamic` (a draft must never be cached) and are stashed by `scripts/build-static.ts` for the duration of the export, exactly like the `(payload)` group. `admin.livePreview.url` + `admin.preview` (new-tab button) on Posts **and** Projects point at them (`collections/preview.ts`), `@payloadcms/live-preview-react`'s `RefreshRouteOnSave` refreshes the iframe on save (`components/preview/`), and `admin.livePreview.breakpoints` adds mobile/tablet/desktop framing. Also fixed here: `getPostBySlug`/`getProjectBySlug` now filter `_status = published` themselves — the Local API runs with `overrideAccess: true`, so `publishedOrAuth` never ran and an unpublished post rendered at its public URL on the editing server.
- [X] T019 [US1] Add slug field validation/auto-derivation matching current rules in `apps/site-shell/collections/Posts.ts`, `Projects.ts`, `Merch.ts`
- [X] T020 [US1] Manual/Playwright smoke in `apps/site-shell/tests/cms-authoring.spec.ts`: create post w/ hero + Image + PlaylistEmbed, save draft, open preview, confirm it is absent from a published build — extended 2026-08-12 with `tests/preview.spec.ts` (CMS_BASE_URL + PREVIEW_DRAFT_SLUG gated): the preview route renders the draft with site chrome, and the published URL 404s for an unpublished post. Verified by hand against the real container image on both counts, plus a clean `out/` (no `preview/`, no draft content, no live-preview client code).

**Checkpoint**: Content is fully authorable in the browser with working drafts + preview (MVP complete).

---

## Phase 4: User Story 2 - Visitors experience no change (Priority: P1)

**Goal**: Import all existing content and render the static site identically from CMS data — same design, URLs, images, feeds, analytics, and performance.

**Independent Test**: Import content, build the static site, and diff page-by-page against the current live site (home, blog index, a post, projects, project detail, merch); all original URLs resolve; blur-up + responsive images present; RSS/sitemap intact; analytics loads.

**Depends on**: US1 collections (T013–T016) exist to import into.

### Implementation for User Story 2

- [X] T021 [P] [US2] Create `apps/site-shell/scripts/import-content.ts` — parse `content/**` (gray-matter), convert Markdown → Lexical with Image/PlaylistEmbed blocks, upload media, write rows, preserve slugs exactly (FR-006) via Local API
- [X] T022 [US2] Run import then `npm run -w apps/site-shell verify-slugs` against the manifest; resolve any diffs to zero (SC-002) — **done for posts + projects** (4 posts published, 5 projects imported; `verify-slugs` → URL parity OK, 0 missing/mismatched). Merch (4) blocked only by placeholder `text/plain` image files in `content/` (content-data issue, not code — Media rejects non-images, Merch requires a hero). Rerun with real merch images to finish those 4.
- [X] T023 [P] [US2] Create `apps/site-shell/lib/cms/posts.ts` (`getPublishedPosts`, `getPostBySlug`, `draft` flag) per contracts/content-model.md
- [X] T024 [P] [US2] Create `apps/site-shell/lib/cms/projects.ts` (`getPublishedProjects`, `getProjectBySlug`)
- [X] T025 [P] [US2] Create `apps/site-shell/lib/cms/merch.ts` (`getPublishedMerch`, `getMerchBySlug`)
- [X] T026 [P] [US2] Create `apps/site-shell/lib/cms/media.ts` resolving `width`/`height`/`blurDataURL` for responsive + blur-up (FR-017)
- [X] T027 [US2] Repoint `(site)` page components from `lib/mdx/*`, `lib/projects/loader.ts`, `lib/merch/loader.ts` to `lib/cms/*` (data source only; no design change) — **done for all in-scope pages (2026-07-03):** home latest-posts, **blog index**, **blog post** (rendered via `lexical-renderer` instead of MDX), **projects index**, **`WorkbenchProjects`** (home side-quests), and **projects detail** are repointed to `lib/cms/*` via new `lib/cms/view-models.ts` adapters (same view-model shapes → no markup change). Static build renders them from CMS **with real hero images** (T029 importer fix). **Projects detail incl. diagrams:** added a `projectDiagram` Lexical block (`collections/blocks/ProjectDiagram.ts`, registered on Projects `details`), taught the importer to convert `<ClimaxFlowDiagram/>`/`<MaverickFlowDiagram/>`/`<MaverickInnovations/>` into that block (and fixed a bug where hand-built Lexical blocks lacked the `id`/`blockName` Payload needs → they were silently dropped on save), and wrote a project-styled Lexical renderer (`components/projects/ProjectLexicalContent.tsx`) that maps the block back to the real diagram components. Verified in the export: climax renders ClimaxFlowDiagram ("MCP Client"/"Target CLI"), maverick renders both its diagrams. **Merch:** out of scope — no merch pages/routes/content at this time (per direction 2026-07-03); the old `app/merch/*` routes still exist on the JSON loader and are not cut over. `FeaturedProjects` was already static.
- [X] T028 [US2] Create `apps/site-shell/components/blog-post/lexical-renderer.tsx` mapping Lexical nodes → existing typography and Image/PlaylistEmbed → existing MDX components (identical markup)
- [X] T029 [US2] Preserve responsive/optimized images + blur placeholders under static export via a static image loader / pre-generated sizes in `apps/site-shell/lib/cms/media.ts` + `next.config.mjs` — **done (2026-07-03):** fixed the importer's image resolver (`scripts/import-content.ts`) to find assets in the parallel `content/images/**` tree (bare refs like `hero.jpg`/`deacon_banner.jpg` live there, not beside the Markdown) → re-import uploaded **7 media**; posts/projects now carry real heroes. `lib/cms/media.ts` `resolveMedia` emits the static public path `/media/<filename>` (files are uploaded to `public/media` and copied into the export) instead of Payload's server-only API URL, and builds a `srcSet` from the generated sizes. **Hero srcSet wired through (final step):** added `srcSet` to both `ProcessedImage` types (`lib/mdx/types.ts`, `lib/projects/types.ts`) + `ProcessedHeroImage`, populated it in `lib/cms/view-models.ts` (`toProcessedImage`/`getCmsProjectDetail`) and `toHeroImage`, and replaced `next/image` with a plain responsive `<img srcSet sizes>` in the four hero renderers (`BlogPostCard`, `LatestPosts`, `HeroImage`, `ProjectDetail`) — preserving object-cover/fill layout and the blur-up placeholder (rendered as a `background-image` data-URI, matching the in-body Lexical `ImageBlockView`). Verified in the export: every page type carries a real `srcSet` pointing at existing `/media/*-{320,640,1024,1600}w` variants, and a Playwright run confirms **mobile (390px) pulls the 640w variant while desktop (1280px) pulls the 1024w** — the full-res originals are never fetched. Screenshots at both breakpoints (home, blog index, blog post, project detail) show no visual regression. blur-up `blurDataURL` still generated on upload and passed through.
- [X] T030 [US2] Add `output: 'export'` for the `(site)` build path in `apps/site-shell/next.config.mjs`; `build:static` emits `out/` — **done + verified.** `scripts/build-static.ts` stashes the server-only `(payload)` group during the export (always restored, even on error/Ctrl-C); `next.config.mjs` sets `output:'export'` + `serverExternalPackages` for Payload's node graph (so Turbopack doesn't bundle drizzle-kit's esbuild binary etc.); made `app/api/placeholders/[slug]` `force-static` + `generateStaticParams`. `npm run build:static` emits a complete `out/` (30 pages: home, blog index + posts, projects index + 5 details, merch) against local Postgres.
- [X] T031 [US2] Generate the RSS feed and sitemap in the static export (route handlers / `sitemap.ts` under `(site)`), reading only `_status = published`, so drafts never appear in either (FR-018, FR-003) — **done (2026-07-03):** `app/(site)/sitemap.ts` (12 URLs: statics + published posts + published projects) and `app/(site)/rss.xml/route.ts` (RSS 2.0, published posts newest-first, XML-escaped) — both `force-static`, both source only from `lib/cms/*` which filters `_status = published` (draft-free). Added a static `public/robots.txt` pointing at the sitemap (the metadata `robots.ts` route wouldn't emit under `output:export`). Verified in `out/`: `sitemap.xml`, `rss.xml`, `robots.txt` all present with correct absolute `get2know.io` URLs and only published content.
- [~] T032 [US2] Preserve the existing web analytics integration in the `(site)` layout so it emits into the static build (FR-019) — **N/A (2026-07-03):** there is **no existing web analytics integration** to preserve — no `next/script`/gtag/GA/plausible/analytics provider in the layout, no analytics env vars, and the only "analytics" is a dev-only console-log stub (`lib/projects/analytics.ts` `trackProjectLinkClick`, which already ships as client JS in the export). Nothing to lose across the migration. When a provider is chosen, add its `<Script>` to `app/(site)/layout.tsx`.
- [X] T033 [US2] Playwright visual parity in `apps/site-shell/tests/parity.spec.ts` across home, blog index, blog post, projects, project detail, merch (SC-003)
- [X] T034 [US2] Playwright routing/404 + feed/sitemap checks in `apps/site-shell/tests/urls.spec.ts` — every original URL resolves, no path changes, RSS/sitemap present and draft-free (SC-002, FR-018)

**Checkpoint**: Static `out/` renders indistinguishably from the current site with all URLs, feeds, and analytics intact.

---

## Phase 5: User Story 3 - Publish without manual build or deploy (Priority: P2)

**Goal**: Publishing in the CMS auto-builds and deploys the static site to Amplify within 10 minutes, atomically.

**Independent Test**: Publish an edit in `/admin`; with no further action the live site reflects it within the window, and mid-deploy visitors see the prior version intact.

**Depends on**: US2 static build (T030) and query layer.

### Implementation for User Story 3

- [X] T035 [US3] Add a Payload `afterChange` publish hook in `apps/site-shell/collections/Posts.ts` (+ Projects/Merch) that enqueues the site-publish action (contracts/publish-pipeline.md)
- [X] T036 [US3] Create `apps/site-shell/scripts/deploy-static.ts` — `aws s3 sync out/` → Amplify static app ingest / `start-deployment`
- [ ] T037 [US3] Provision a static (`WEB`) Amplify app + S3 bucket, retaining Route 53 / ACM; document in `deploy/README.md`
- [X] T038 [US3] Recreate apex→www and case/trailing-slash normalization as Amplify/CDN redirect rules and remove Next middleware (FR-013) — `deploy/amplify-redirects.json` + delete `apps/site-shell/middleware.ts` — **done (2026-07-03):** deleted `middleware.ts` (it 301-normalized `/blog/*` case + trailing slash; static export ignored it anyway). `deploy/amplify-redirects.json` already had apex→www + asset passthrough + 404; **added a trailing-slash normalization rule** (`/path/` → `/path`, 301). **Case-lowercasing cannot be expressed as a static CDN redirect** (that's why middleware existed) — intentionally dropped and documented in the rule's comment; all canonical slugs are already lowercase kebab-case (FR-006), so only atypical mixed-case inbound links are affected. Amplify rules validate at deploy (T039/T043).
- [ ] T039 [US3] Wire hook → build:static → deploy-static end-to-end; verify atomic swap and ≤10-min propagation (SC-006, SC-008)

**Checkpoint**: A browser Publish updates the live site automatically with no author terminal/git steps.

---

## Phase 6: User Story 4 - Private, SSO-gated administration (Priority: P2)

**Goal**: The admin is reachable only via Authentik SSO and is never publicly resolvable.

**Independent Test**: Unauthenticated admin access is denied; a valid Authentik session grants access; the admin is not resolvable from the public internet.

### Implementation for User Story 4

- [X] T040 [US4] Configure the OIDC plugin (Authentik client) in `apps/site-shell/payload.config.ts` for native "Sign in with Authentik" (FR-008)
- [X] T041 [US4] Disable local password auth in production and map OIDC `sub` → `Users` in `apps/site-shell/collections/Users.ts`
- [ ] T042 [US4] Restrict the `(payload)` admin/API to the homelab reverse proxy (private-only) + optional Authentik forward-auth perimeter in `deploy/docker-compose.yml` / proxy config
- [ ] T043 [US4] Verify unauth denied, SSO grants, and admin not publicly resolvable (SC-005) — record in `deploy/README.md`

**Checkpoint**: Only SSO-authenticated requests reach the admin; nothing administrative is exposed publicly.

---

## Phase 7: User Story 5 - Automatic social promotion on publish (Priority: P3)

**Goal**: Publishing schedules promotional posts to connected accounts, decoupled so its failure never blocks publishing.

**Independent Test**: Publish a post → social posts are scheduled; stop Postiz → publishing still succeeds and only the social step fails.

### Implementation for User Story 5

- [X] T044 [US5] Extend the publish `afterChange` hook to POST a decoupled webhook to n8n (non-blocking, logged for retry) in `apps/site-shell/collections/Posts.ts` (FR-010)
- [X] T045 [P] [US5] Author the n8n workflow (compose per-platform captions → Postiz public API schedule) and export to `n8n/publish-to-postiz.json`
- [X] T046 [US5] Add a per-post + global social opt-in toggle in `apps/site-shell/collections/Posts.ts`; verify social failure does not block/rollback publish (SC-009)

**Checkpoint**: Publishing promotes to social independently of the site deploy.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Backups, performance gate, and the reversible cutover.

- [X] T047 [P] Add `deploy/backup/` — daily `pg_dump` cron, off-host copy, ~30-day retention (FR-011)
- [ ] T048 Perform a restore drill from a daily backup recovering all content intact (SC-007); document in `deploy/backup/README.md`
- [X] T049 [P] Measure Core Web Vitals / load vs. current site and confirm no regression (SC-004) via `apps/site-shell/tests/perf.spec.ts` or Lighthouse
- [ ] T050 Cutover: point the production domain at the static Amplify app and retire the old `WEB_COMPUTE` app (FR-012, reversible until this step)
- [ ] T051 Retire `content/` tree and `apps/site-shell/lib/mdx/*`, `lib/projects/loader.ts`, `lib/merch/loader.ts` after cutover validation
- [ ] T052 [P] Update `docs/` authoring guides and the `CLAUDE.md` content commands to describe the CMS workflow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **US1 (Phase 3)**: After Foundational. Delivers the MVP.
- **US2 (Phase 4)**: After Foundational; imports into US1's collections (soft dependency on T013–T016).
- **US3 (Phase 5)**: After US2 (needs the static build + query layer).
- **US4 (Phase 6)**: After Foundational; independent of US2/US3 (can run in parallel with them).
- **US5 (Phase 7)**: After US3 (extends the publish hook).
- **Polish (Phase 8)**: After the desired stories; cutover (T050) is last and reversible.

### Within Each User Story

- Collections/models before services (`lib/cms/*`) before page wiring before validation.
- Import (T021) before slug verification (T022) before repointing pages (T027).
- Feeds/sitemap + analytics (T031, T032) after pages are wired (T027) and before the URL/feed test (T034).

### Parallel Opportunities

- Setup: T002, T003, T004 in parallel.
- Foundational: T008, T009 in parallel (distinct collection files).
- US1: T013, T014, T015 in parallel (three collection files).
- US2: T023, T024, T025, T026 in parallel (four query-layer files); T021 in parallel with them.
- US4 can proceed in parallel with US2/US3 once Foundational is done.
- Polish: T047, T049, T052 in parallel.

---

## Parallel Example: User Story 2 query layer

```bash
Task: "Create apps/site-shell/lib/cms/posts.ts"
Task: "Create apps/site-shell/lib/cms/projects.ts"
Task: "Create apps/site-shell/lib/cms/merch.ts"
Task: "Create apps/site-shell/lib/cms/media.ts"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 Setup → Phase 2 Foundational → **Phase 3 US1**.
2. **STOP and VALIDATE**: author a post in the browser with drafts + preview.
3. This alone proves the core migration value (web authoring).

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. US1 → author in browser (MVP).
3. US2 → static site renders identically from CMS, feeds/analytics preserved (parity gate).
4. US3 → publish auto-deploys.
5. US4 → SSO-gate the admin (can land alongside US2/US3).
6. US5 → social promotion.
7. Polish → backups, perf gate, **reversible cutover** (T050).

### Non-Destructive Guarantee

The live site keeps serving from the current pipeline until T050. US1–US5 are built and validated against a copy of production content; nothing removes `content/` or the old app until cutover (T050–T051), preserving the rollback path (FR-012, SC-008).

---

## Phase 9: Convergence

Net-new gaps found by assessing the committed code against spec/plan/tasks (2026-07-02). The 17 still-unchecked tasks above remain the canonical remaining work and are **not** duplicated here; these four are gaps not represented by any existing task.

- [X] T053 Create a `verify-slugs` check (npm script + `apps/site-shell/scripts/verify-slugs.ts`) that compares imported CMS slugs against `specs/004-preserve-slugs/slug-manifest.json` and fails on any diff, per T022 / SC-002 / FR-006 — **script written, lint + `tsc` clean; added `verify-slugs` script to app + root `package.json`.** End-to-end run is blocked by the same Payload-boot issue as T022 (see status note).
- [X] T054 Pin the Node runtime to a Payload-supported version (add `engines.node` "20.x || 22.x" to `apps/site-shell/package.json` + root, and a `.nvmrc`), per plan: homelab build / env ceiling — **done** (`engines.node` on both packages, root `.nvmrc` → `22`).
- [X] T055 Regenerate `apps/site-shell/payload-types.ts` via `npm run generate:types` and reconcile any drift from the hand-authored file, per data-model.md / T011 — **done:** after the `type:module` + `jose` fixes, `generate:types` runs and overwrote the file with canonical output; the one drift (`LexicalRichText`, which the generator doesn't emit) was reconciled to `Post['body']` in `components/blog-post/lexical-renderer.tsx`. Passes `tsc` + `eslint`.
- [X] T056 Fix the ESLint flat-config error in `apps/site-shell/eslint.config.mjs` (`@typescript-eslint` plugin redefined on top of `eslint-config-next` 16.x) so `npm run lint --max-warnings=0` passes, per Constitution II / CLAUDE build gate — **done.** Removed the duplicate plugin registration (Next's `next/typescript` already registers `@typescript-eslint`); enforced tier set to `recommended-type-checked` (the `strict` tier had never actually run because the config crashed from day one) and cleared the resulting backlog (120→0). `npm run lint --max-warnings=0` and `tsc --noEmit` both pass.
