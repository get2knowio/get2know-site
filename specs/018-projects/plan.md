# Implementation Plan: The Projects List and Project Pages, in Color

**Branch**: `018-projects`, into `redesign` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/018-projects/spec.md`

## Summary

One function groups the CMS's projects into cards, rows and an archive, and one turns an entry into its page. Both pages are drawn from the shared parts on `g2k-ground`, so neither knows a project by name. Each site update asks GitHub for the latest release and license, and writes a temporary forward for every project that was public and has been taken down.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Payload 3, sharp. No new dependency
**Storage**: No database change. One new rule on an existing field, and new hints
**Testing**: Jest for the list, the page, the facts, the forwards and the artwork; Playwright with axe on finished sites with none, one, two, five and eight invented projects (see [quickstart.md](./quickstart.md))
**Target Platform**: The static export, and previews on the CMS server
**Constraints**: An update never waits on or fails because of GitHub (FR-026); nothing about a draft in the finished files (SC-006); a project that was never announced gets no forward (FR-028)

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | Addresses, sitemap and feed identical to `redesign`'s; an address that goes away forwards |
| II. Type Safety & Modern Standards | ✅ PASS | One set of project fields for the band, the cards, the rows and the page |
| III. Content Preservation & Ownership | ✅ PASS | Every write-up kept word for word. No content edited |
| IV. Progressive Enhancement | ✅ PASS | Both pages are whole without JavaScript. Only the filter needs it |
| V. Static Publishing & Operations | ✅ PASS | Same build and delivery; the check for unannounced projects also knows the sharing pictures |
| VI. Self-Hosting & Data Ownership | ✅ PASS | GitHub is told a public repository's name, and nothing else |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── app/(site)/projects/page.tsx, [slug]/page.tsx     # REPLACED
├── app/(site)/preview/projects/[slug]/page.tsx       # EDIT: the same page, with drafts in it
├── components/projects/
│   ├── ProjectsView.tsx, FamilyFilter.tsx            # NEW: the list, and its buttons
│   ├── ProjectCard.tsx, ProjectRows.tsx              # NEW: a large card; rows for everything else
│   ├── ProjectPageView.tsx                           # NEW: a project's page
│   ├── ProjectFacts.tsx, ProjectLinks.tsx            # NEW: At a glance; the band's buttons
│   └── ProjectBox.tsx, KnowLine.tsx                  # NEW: the box at the foot; "get 2 know your…"
├── components/ui/ArrowLink.tsx                       # NEW: taken out of the homepage's band
├── components/ui/Logo.tsx                            # EDIT: the lettering drawn once, used many times
├── lib/projects/
│   ├── entry.ts, list.ts, page.ts                    # NEW: a CMS entry; the list; the page
│   ├── families.ts                                   # EDIT: headings and sentences
│   └── github.ts                                     # NEW: release and license
├── lib/cms/project-pages.ts                          # NEW: what the two pages read
├── lib/build/public-artwork.ts                       # EDIT: every page, and sharing pictures
├── lib/build/amplify-rules.ts                        # EDIT: forwards for projects taken down
├── lib/site-update/                                  # EDIT: passes on both, and what GitHub didn't answer
├── components/admin/SiteStatus.tsx                   # EDIT: says so on the dashboard
└── tests/unit/{project-pages,github-facts}, tests/e2e/projects.spec.ts
deploy/amplify-redirects.json                         # EDIT: where the forwards go
```

Removed: the old project page and card (`ProjectDetail*`, `ui/Card`), and `lib/projects/{loader,schema,types,status}.ts`, which read projects from a file.

## Design documents

- [research.md](./research.md): the decisions, and what was found while building
- [contracts/leaving-and-facts.md](./contracts/leaving-and-facts.md): what an update passes between its steps, for spec 015
- [quickstart.md](./quickstart.md): how to look at it and check it
