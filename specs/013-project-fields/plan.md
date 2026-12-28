# Implementation Plan: Project Fields in the CMS

**Branch**: `013-project-fields` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/013-project-fields/spec.md`

## Summary

Add the fields the redesign needs to Projects and Posts, a private Artwork library, and two single items, What's next and About. Everything is additive: one database migration that only creates, no change to a public page, and today's fields stay where today's pages read them.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Payload 3.93 with `@payloadcms/db-postgres`. No new dependency.
**Storage**: PostgreSQL; artwork files in `private-artwork/` inside the existing media volume
**Testing**: Jest for the rules that are plain functions; a scripted run against a copy of the content for everything that needs Payload (see [quickstart.md](./quickstart.md))
**Target Platform**: The homelab CMS server, and the static export it builds
**Constraints**: Public output must not change (FR-004, SC-002); drafts must save with anything missing (FR-010); artwork must stay private until a page uses it (FR-017)
**Scale/Scope**: One author, low tens of projects and posts

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | The migration only adds, and its `down` returns the exact earlier schema |
| II. Type Safety & Modern Standards | ✅ PASS | Strict types throughout; `payload-types.ts` regenerated |
| III. Content Preservation & Ownership | ✅ PASS | Every existing table compared before and after; unchanged |
| IV. Progressive Enhancement | ✅ PASS | Releasable by itself; no page reads the new fields yet |
| V. Static Publishing & Operations | ✅ PASS | The export removes artwork and fails if any is left |
| VI. Self-Hosting & Data Ownership | ✅ PASS | Artwork stays in the CMS's own volume, for signed-in users only |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── collections/
│   ├── Artwork.ts                    # NEW: private logos and screenshots
│   ├── Projects.ts, Posts.ts         # EDIT: new fields
│   ├── Media.ts                      # EDIT: image endpoint refuses subfolders
│   ├── fields/                       # NEW: project-page, link-url, row-label
│   └── hooks/                        # NEW: related-projects, keep-original-file,
│                                     #      plain-file-names; EDIT: publish
├── globals/                          # NEW: WhatsNext, About
├── lib/
│   ├── design/project-palette.ts     # NEW: the ten colors
│   ├── cms/private-artwork.mjs       # NEW: where artwork lives, and its blocked address
│   ├── cms/svg-external-references.ts # NEW
│   └── build/private-artwork.ts      # NEW: removes artwork from the export
├── migrations/20261228_162002_project_fields.*  # NEW
├── next.config.mjs                   # EDIT: 404 for the artwork address
├── payload.config.ts                 # EDIT: register the above
└── scripts/build-static.ts, prune-media.ts      # EDIT
```

## Design documents

- [research.md](./research.md): the decisions and what was found in testing
- [data-model.md](./data-model.md): every new field
- [contracts/artwork-privacy.md](./contracts/artwork-privacy.md): what must stay true of artwork
- [quickstart.md](./quickstart.md): how to check it, and how to release it
- [tasks.md](./tasks.md)

## Complexity Tracking

None required.
