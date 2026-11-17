# Implementation Plan: Payload CMS Migration

**Branch**: `master` (non-branch spec-kit flow; feature dir `specs/012-payload-cms-migration`) | **Date**: 2026-07-01 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/012-payload-cms-migration/spec.md`

## Summary

Replace the file-in-git + Amplify-build workflow with a self-hosted Payload CMS installed into the existing Next.js app. Content moves from MDX/JSON into PostgreSQL; the existing frontend is preserved verbatim and reused as a static generator. The homelab runs the app as the editing server (admin + Postgres, SSO-gated via Authentik) and, on publish, builds a static export and hands it to AWS Amplify (static hosting) via S3. DNS/cert stay in AWS. Publishing optionally schedules social posts through a self-hosted Postiz via n8n. The migration is incremental and non-destructive: the current site keeps serving until cutover.

## Technical Context

**Language/Version**: TypeScript 5.9 (strict); Node 20+ runtime
**Primary Dependencies**: Next.js 16 (App Router, React 19); Payload 3 (`@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/richtext-lexical`); a community OIDC plugin; existing Tailwind CSS + Shadcn UI (unchanged); n8n + Postiz (social)
**Storage**: PostgreSQL (Payload datastore = content system of record); homelab disk for media uploads (bundled into the static export)
**Testing**: Playwright (E2E + visual parity) and Jest (unit) — existing harnesses reused
**Target Platform**: Homelab Linux/Docker host runs the CMS + build; AWS Amplify (static/`WEB`) serves the output; Route 53 / ACM retained
**Project Type**: Web — one Next.js app that is both the public frontend and the CMS (admin isolated in a route group)
**Performance Goals**: No Core Web Vitals regression vs. current site (SC-004); published change live within 10 minutes (SC-006)
**Constraints**: Exact visual parity (SC-003, FR-007); unchanged URLs (FR-005/006); static export precludes runtime middleware (redirects move to the CDN/host); CMS private + SSO-gated, never public (FR-008, Principle VI); datastore is system of record with daily off-host backups (FR-011)
**Scale/Scope**: Single author; low tens of posts/projects/merch items; negligible concurrency

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Evaluated against constitution **v2.0.0** (amended for this migration).

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | Non-destructive, reversible until cutover (FR-012); parity + URL gates (SC-002/003/008) |
| II. Type Safety & Modern Standards | ✅ PASS | TS strict end-to-end; Payload and frontend both TypeScript |
| III. Content Preservation & Ownership | ✅ PASS | Full-fidelity import (FR-006); CMS datastore = system of record; daily off-host backups (FR-011) |
| IV. Progressive Enhancement | ✅ PASS | Phased, each phase independently testable; live site untouched until cutover |
| V. Static Publishing & Operations | ✅ PASS | Homelab build; Amplify static host; auto-publish (FR-004); CMS unreachable from host (FR-014) |
| VI. Self-Hosting & Data Ownership | ✅ PASS | Self-hosted Payload + Postgres; SSO-gated private admin (FR-008); Amplify/Postiz auxiliary only |

**Result**: No violations. Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/012-payload-cms-migration/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── content-model.md
│   └── publish-pipeline.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
apps/site-shell/
├── payload.config.ts                 # NEW — collections, db adapter, OIDC plugin
├── payload-types.ts                  # NEW — generated types
├── app/
│   ├── (payload)/                    # NEW — admin + API route group (homelab-only)
│   │   ├── admin/[[...segments]]/
│   │   └── api/[...slug]/
│   └── (site)/                       # existing public routes, moved under a group
│       ├── page.tsx, blog/, projects/, merch/, posts/  (unchanged design)
├── lib/
│   ├── cms/                          # NEW — Payload Local API query layer
│   │   ├── posts.ts, projects.ts, merch.ts, media.ts
│   └── mdx/, projects/, merch/       # loaders retired at cutover
├── collections/                      # NEW — Posts, Projects, Merch, Media, Users
├── scripts/
│   ├── import-content.ts             # NEW — one-time MDX/JSON → Payload import
│   └── deploy-static.ts              # NEW — build → s3 sync → Amplify
├── next.config.mjs                   # EDIT — output:'export' for (site); drop middleware
└── (content/ retired at cutover)

deploy/
├── docker-compose.yml                # NEW — app (server) + Postgres (homelab)
└── backup/                           # NEW — pg_dump cron + off-host copy

n8n/                                  # NEW — publish → Postiz workflow (exported)
```

**Structure Decision**: Keep the `apps/site-shell` monorepo layout (constitution: Project Structure). Payload installs *into* that app; the admin/API live in an `(payload)` route group so the public `(site)` group can be statically exported while the admin runs server-only in the homelab. The existing public routes and all design code move under `(site)` unchanged — no component or style edits.

## Phase 0 — Research

See [research.md](./research.md). All spec clarifications were resolved in the `/speckit-clarify` session; Phase 0 records the technical decisions (Payload deployment model, static-export strategy for a Payload-in-Next app, image-fidelity approach, OIDC/forward-auth, deploy hand-off to Amplify, Postiz orchestration, middleware removal).

## Phase 1 — Design & Contracts

- [data-model.md](./data-model.md) — Posts, Projects, Merch, Media, Users collections with fields, relationships, validation, and draft/publish states, mapped 1:1 from the current frontmatter/Zod schemas.
- [contracts/content-model.md](./contracts/content-model.md) — the CMS collection field contract (the shape the frontend/build read).
- [contracts/publish-pipeline.md](./contracts/publish-pipeline.md) — the publish → build → deploy → Postiz contract and its guarantees.
- [quickstart.md](./quickstart.md) — runnable validation: stand up Payload+Postgres, import content, build static, verify parity, deploy to Amplify.

**Agent context**: handled by the `after_plan` agent-context hook (below), which refreshes the managed Spec Kit section of `CLAUDE.md` to reference this plan.

## Complexity Tracking

No constitution violations — none required.
