# Implementation Plan: The Homepage, with Project Colors

**Branch**: `017-homepage`, into `redesign` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/017-homepage/spec.md`

## Summary

One function turns a CMS entry into a tab, and one component draws the tabs. The project's color is three CSS variables on an element with the class `g2k-ground`, which redefines the tokens inside it, so every shared part from spec 016 works on a color without knowing about projects. The export writes copies of the logos and screenshots the homepage uses, and the originals stay private.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Payload 3, sharp (already used for images). No new dependency.
**Storage**: No database change. The one new admin field is a link, which stores nothing
**Testing**: Jest for the tabs, the band and the artwork; Playwright with axe on finished sites with one, two, five and eight invented projects (see [quickstart.md](./quickstart.md))
**Target Platform**: The static export, and previews on the CMS server
**Constraints**: No layout shift while the band moves (SC-008); less than 30 KB added to the homepage's own files (SC-009); no unannounced project in the finished files (SC-005)

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | Addresses, sitemap and feed identical; other pages compared with `main` |
| II. Type Safety & Modern Standards | ✅ PASS | One palette, one shared color part |
| III. Content Preservation & Ownership | ✅ PASS | The page is written in the CMS. No content edited |
| IV. Progressive Enhancement | ✅ PASS | Tabs are links without JavaScript. Held on `redesign` until launch |
| V. Static Publishing & Operations | ✅ PASS | Same build; the check for unannounced projects also knows the new copies |
| VI. Self-Hosting & Data Ownership | ✅ PASS | Original artwork never leaves the CMS |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── app/(site)/page.tsx                 # REPLACED
├── app/(site)/preview/home/page.tsx    # NEW: the homepage with drafts in it
├── components/home/
│   ├── HomeView.tsx                    # NEW: shared by the page and its preview
│   ├── ProjectBand.tsx, useBandMotion.ts   # NEW: the band, and how it moves
│   └── LatestPosts.tsx                 # REPLACED
├── components/admin/HomepagePreviewLink.tsx   # NEW: under "Show on the homepage"
├── components/ui/Logo.tsx              # EDIT: LogoWords, the lettering inside a heading
├── lib/home/band.ts, whats-next.ts     # NEW: a CMS entry as a tab; the starting words
├── lib/cms/homepage.ts                 # NEW: what the page reads
├── lib/cms/public-artwork.ts           # NEW: addresses and sizes of public artwork
├── lib/build/public-artwork.ts         # NEW: writes those files into the export
├── lib/design/project-palette.ts       # EDIT: softer text, groundOf, groundStyle
├── lib/site-update/check.ts            # EDIT: knows the new copies
└── tests/unit/{home-band,project-band,public-artwork}, tests/e2e/homepage.spec.ts
```

Removed: `FeaturedProjects`, `WorkbenchProjects`, the old `LatestPosts`, and `lib/projects/featured.ts`, which had project names in it.

## Design documents

- [research.md](./research.md): the decisions, and what was found while building
- [contracts/project-color.md](./contracts/project-color.md): what spec 018 builds on
- [quickstart.md](./quickstart.md): how to look at it and check it
