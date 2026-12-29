# Implementation Plan: Safe Announcing

**Branch**: `014-build-safe-announcing` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/014-safe-announcing/spec.md`

## Summary

Three changes make publishing the only way to announce a project. The finished site is searched before it is sent, and an update stops if it shows a project that hasn't been announced. Taking something down updates the site by itself. And only a person signed in to the CMS can publish, take down or delete a project. The CMS now keeps a lasting record of what is live, so the dashboard can say whether the site matches.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Payload 3.93, the AWS SDK. No new dependency.
**Storage**: PostgreSQL: two columns on projects (and on their versions) and one small table
**Testing**: Jest for the rules that are plain functions; scripted runs of the real server, with full site updates sent to a stand-in for AWS, for everything else (see [quickstart.md](./quickstart.md))
**Target Platform**: The homelab CMS server, and the static export it builds
**Constraints**: Public pages must not change (SC-003); a check that can't run must stop the update (FR-011); nothing found may leave the CMS (FR-021)
**Scale/Scope**: One author, low tens of projects and posts

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | The migration only adds, and its `down` returns the exact earlier schema and data. All 14 pages, the sitemap and the feed are unchanged |
| II. Type Safety & Modern Standards | ✅ PASS | Strict types throughout; `payload-types.ts` regenerated |
| III. Content Preservation & Ownership | ✅ PASS | An assistant's edit to a live project is kept as a draft |
| IV. Progressive Enhancement | ✅ PASS | Releasable by itself, before any new page exists |
| V. Static Publishing & Operations | ✅ PASS | The check runs where the site is built. A stop leaves the live site alone |
| VI. Self-Hosting & Data Ownership | ✅ PASS | Drafts, previews and findings stay in the CMS, behind its sign-in |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── lib/site-update/                  # NEW
│   ├── check.ts                      #   searches the finished files
│   ├── content.ts                    #   reads what is public and what isn't
│   ├── state.ts, store.ts            #   the lasting record of the live site
│   └── report.ts, types.ts           #   what the build hands to the CMS
├── collections/hooks/
│   ├── publish.ts                    # EDIT: unpublish, delete, restart, sharing
│   └── owner-publishes.ts            # NEW: assistants save drafts; announced date
├── globals/SiteUpdate.ts             # NEW: hidden, holds the record
├── lib/cms/published-links.ts        # NEW: no links to drafts reach a page
├── lib/cms/preview-access.ts         # NEW: previews need a sign-in
├── lib/projects/featured.ts          # NEW: today's homepage cards, server only
├── lib/build/amplify-job.ts          # NEW: waits until the site is live
├── lib/build/prune-export-media.ts   # EDIT: only images a page uses
├── lib/build/publish-pipeline.ts     # EDIT: "stopped", and an observer
├── components/admin/                 # EDIT: SiteStatus, PendingPublishPanel
├── migrations/20261229_014131_safe_announcing.*  # NEW
└── scripts/build-static.ts, deploy-static.ts     # EDIT
```

## Design documents

- [research.md](./research.md): the decisions and what was found in testing
- [data-model.md](./data-model.md): the new fields and the record
- [contracts/site-check.md](./contracts/site-check.md): what the check promises, and what later specs must keep
- [quickstart.md](./quickstart.md): how to check it, and how to release it
- [tasks.md](./tasks.md)

## Complexity Tracking

None required.
