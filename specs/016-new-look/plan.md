# Implementation Plan: The New Look and Shared Parts

**Branch**: `016-new-look`, into `redesign` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/016-new-look/spec.md`

## Summary

One file of tokens and one of styles replace the old theme. A small set of shared parts replaces styles that were repeated in every component, and each of today's pages is rebuilt from them with its content untouched. The fonts are in the repository. Nothing goes to `main`, so the live site and CMS releases stay as they are.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Tailwind 3.4, next-themes, Lucide. No new dependency.
**Storage**: None. The theme choice is in the visitor's browser
**Testing**: Jest for tokens, menu and parts; Playwright with axe on the finished static site (see [quickstart.md](./quickstart.md))
**Target Platform**: The static export, and draft previews on the CMS server
**Constraints**: Text, images, addresses, titles, sitemap and feed don't change (SC-004, SC-005); the CMS's screens don't change (FR-022); under 200 KB of fonts a page (SC-007)
**Scale/Scope**: 14 exported pages, about 30 components

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | Every page's words, images and links compared with the export from `main` |
| II. Type Safety & Modern Standards | ✅ PASS | Strict types; one component for each shared part |
| III. Content Preservation & Ownership | ✅ PASS | No content edited. The biography moved to `content/about/founder.md` |
| IV. Progressive Enhancement | ✅ PASS | Works without JavaScript. Held on `redesign` until launch, on purpose |
| V. Static Publishing & Operations | ✅ PASS | Same build, same check for unannounced projects |
| VI. Self-Hosting & Data Ownership | ✅ PASS | Fonts now come from the site itself |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── app/
│   ├── styles/tokens.css         # NEW: every color, in both themes
│   ├── globals.css               # REPLACED: type, shared parts, page layouts
│   ├── fonts/                    # NEW: Manrope, Inter, JetBrains Mono, licenses
│   ├── global-not-found.tsx      # NEW: becomes 404.html
│   ├── favicon.ico, (site)/icon.svg   # the new symbol
│   └── (site)/                   # EDIT: every page
├── components/
│   ├── site/                     # NEW: page frame, menu, theme button, footer
│   ├── ui/                       # REPLACED: the shared parts
│   └── blog/, blog-post/, projects/   # EDIT: built from the shared parts
├── lib/navigation.ts, site-shell.ts, links.ts
├── public/assets/get2know-share.png   # NEW: default sharing picture
├── tailwind.config.ts            # REPLACED: tokens only
└── tests/unit/{design-tokens,shared-parts,layout}, tests/e2e/look.spec.ts
content/about/founder.md          # the old footer's biography, for spec 019
get2know/DESIGN_SYSTEM.md         # REPLACED: the rules, and where things are
```

## Design documents

- [research.md](./research.md): the decisions, and what was found while building
- [contracts/shared-parts.md](./contracts/shared-parts.md): the parts the later specs build on
- [quickstart.md](./quickstart.md): how to look at it and check it
- [tasks.md](./tasks.md)

## Complexity Tracking

None required.
