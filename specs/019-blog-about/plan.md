# Implementation Plan: The Blog, Posts and About

**Branch**: `019-blog-about`, into `redesign` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/019-blog-about/spec.md`

## Summary

`lib/blog/` turns posts into the list and into a post's page, and `lib/about/` turns the CMS's About into its page, its links and the author of every post. The menu and footer ask whether About is published each time they are drawn, so the page and everything that leads to it come and go together. A site update also makes each post's sharing picture.

## Technical Context

**Language/Version**: TypeScript (strict); Node 22
**Primary Dependencies**: Next.js 16, React 19, Payload 3, sharp. No new dependency
**Storage**: No database change. New hints, and a preview for About
**Testing**: Jest for the list, a post, headings, About and sharing pictures; Playwright with axe on finished sites with none, one, two, six and thirty posts (see [quickstart.md](./quickstart.md))
**Target Platform**: The static export, and previews on the CMS server
**Constraints**: Nothing about a draft post, a draft project or an unpublished About in the finished files (FR-029); the CMS server's image is still built without a database

## Constitution Check

| Principle | Status | Notes |
|---|---|---|
| I. Migration & Change Integrity | ✅ PASS | Addresses, sitemap and feed identical to `redesign`'s while About is unpublished |
| II. Type Safety & Modern Standards | ✅ PASS | One mark for a project, and one set of filter buttons, shared with the Projects page |
| III. Content Preservation & Ownership | ✅ PASS | Every post kept word for word. No content edited |
| IV. Progressive Enhancement | ✅ PASS | All three pages are whole without JavaScript. Only the topic buttons and the mark on the section being read need it |
| V. Static Publishing & Operations | ✅ PASS | Same build and delivery; the check for unannounced projects also knows the sharing pictures |
| VI. Self-Hosting & Data Ownership | ✅ PASS | No new outside service |

**Result**: No violations.

## Project Structure

```text
apps/site-shell/
├── app/(site)/blog/page.tsx, [slug]/page.tsx         # REPLACED
├── app/(site)/about/page.tsx                         # NEW
├── app/(site)/preview/about/page.tsx                 # NEW; the post's preview draws the new page
├── app/(site)/layout.tsx, app/global-not-found.tsx   # EDIT: ask the CMS about About
├── components/blog/{BlogView,BlogList,PostMeta}      # NEW: the list, its buttons, a post's small print
├── components/blog-post/{PostView,SectionList}       # NEW: a post, and "On this page"
├── components/about/AboutView.tsx                    # NEW
├── components/projects/ProjectMarks.tsx              # NEW: a project's square and name
├── components/ui/FilterButtons.tsx                   # NEW: taken out of the Projects page
├── components/ui/RichText.tsx                        # EDIT: headings have addresses
├── lib/blog/{topics,entry,list,post,reading-time}.ts # NEW
├── lib/about/{page,links}.ts                         # NEW
├── lib/rich-text/headings.ts                         # NEW: a heading's address, from its words
├── lib/cms/{blog,about,share-image}.ts               # NEW: what the pages read
├── lib/build/share-images.ts                         # NEW: 1200 by 630
├── lib/projects/github.ts                            # EDIT: see research.md, 7
├── scripts/build-static.ts                           # EDIT: leaves out pages that have nothing to show
├── collections/Posts.ts, globals/About.ts            # EDIT: hints, and About's preview
└── tests/unit/{blog,about,share-images}, tests/e2e/blog.spec.ts
```

Removed: `BlogPostCard`, `BlogPostArticle` and `lib/cms/view-models.ts`, which drew the old pages.

## Design documents

- [research.md](./research.md): the decisions, and what was found while building
- [contracts/about-and-headings.md](./contracts/about-and-headings.md): what later work can rely on
- [quickstart.md](./quickstart.md): how to look at it and check it
