---
description: "Task list for Project Fields in the CMS"
---

# Tasks: Project Fields in the CMS

**Input**: Design documents from `specs/013-project-fields/`

## Phase 1: Foundation

- [x] T001 Ten-color palette in `lib/design/project-palette.ts`
- [x] T002 Artwork collection, stored in the media volume, in `collections/Artwork.ts`
- [x] T003 Keep artwork private: `next.config.mjs`, `collections/hooks/plain-file-names.ts`, `lib/build/private-artwork.ts`

## Phase 2: User Story 1, nothing already there breaks (P1)

- [x] T004 Label today's status, tier and hero image as for the current site
- [x] T005 Migration that only adds, with a working `down`
- [x] T006 Compare every existing table before and after the migration
- [x] T007 Save and publish every existing entry with no new field; restore an old version
- [x] T008 Compare the exported site before and after

## Phase 3: User Story 2, describe a project fully (P1)

- [x] T009 Filing, look and page section fields in `collections/fields/project-page.ts`
- [x] T010 Homepage rule on publish, not on draft
- [x] T011 Related projects: order, notes, no self-links or repeats, deleted projects dropped

## Phase 4: User Story 3, artwork (P2)

- [x] T012 Keep files byte for byte, WebP included
- [x] T013 Refuse SVGs that link to outside files
- [x] T014 Description required for screenshots

## Phase 5: User Story 4, posts (P2)

- [x] T015 Ordered topics and linked projects in `collections/Posts.ts`

## Phase 6: User Story 5, What's next and About (P3)

- [x] T016 `globals/WhatsNext.ts`, published by the migration
- [x] T017 `globals/About.ts`, empty and unpublished

## Phase 7: Checks

- [x] T018 Unit tests for the palette, SVG check, related projects and artwork privacy
- [x] T019 Editing screens opened in a browser
- [x] T020 AI assistant keys: the same tools as before, and no artwork files

## Phase 8: Release (needs the owner's go-ahead)

- [ ] T021 Back up the live database and uploaded files; check its version and for a `dev` row
- [ ] T022 Release and update the live CMS
- [ ] T023 Check the live CMS and one publish
