---
description: "Task list for Safe Announcing"
---

# Tasks: Safe Announcing

**Input**: Design documents from `specs/014-safe-announcing/`

## Phase 1: Foundation

- [x] T001 Announced date and name switch in `collections/fields/project-page.ts`
- [x] T002 Hidden `site-update` item and its state in `globals/SiteUpdate.ts` and `lib/site-update/`
- [x] T003 Migration that only adds, dates what is already public, and has a working `down`

## Phase 2: User Story 1, nothing unannounced gets out (P1)

- [x] T004 The check in `lib/site-update/check.ts`, run last by `scripts/build-static.ts`
- [x] T005 Export only the images that a page references
- [x] T006 Leave links to drafts out of what pages are given
- [x] T007 Previews and the image list need a sign-in
- [x] T008 Homepage cards only for published projects

## Phase 3: User Stories 2 and 3, announce and take down (P1)

- [x] T009 Set the announced date on first publish
- [x] T010 Update the site on unpublish and delete, for collections and single items

## Phase 4: User Story 4, only the owner announces (P2)

- [x] T011 Assistants' changes become drafts; publishing, taking down and deleting are refused

## Phase 5: User Story 5, know whether the site is up to date (P2)

- [x] T012 Lasting record, and resuming after a restart
- [x] T013 Wait for Amplify, then share a new post once
- [x] T014 Dashboard: status, findings, what is still live, and Try again
- [x] T015 Waiting list: never announced, taken down, and the single items

## Phase 6: Checks

- [x] T016 Unit tests for every rule that is a plain function
- [x] T017 Full updates on a copy: ten linked drafts, a stop, an announcement, a take-down, a failed deploy, a restart
- [x] T018 Compare the exported site before and after
- [x] T019 Dashboard and project screens opened in a browser

## Phase 7: Release (needs the owner's go-ahead)

- [ ] T020 Back up the live database and uploaded files
- [ ] T021 Release and update the live CMS
- [ ] T022 Update the site once from the dashboard, and check it
