# Requirements Checklist: The New Look and Shared Parts

**Purpose**: Record how each requirement was checked before review
**Created**: 2026-12-29
**Feature**: [spec.md](../spec.md)

Checked on the static site and the server build, made from a scratch copy of today's content. The live site and CMS were not touched.

- [x] FR-001 to FR-003, SC-009: nothing goes to `main`; the checks run for `redesign`; the check for unannounced projects passed on the new export
- [x] FR-004 to FR-007, SC-003, SC-006: unit tests search the code and compute every contrast; the finished files searched for the old names
- [x] FR-008, FR-009: device theme, a change of device theme, the button, and a new page after it, in a browser
- [x] FR-010 to FR-013: unit tests, and the phone panel by keyboard in a browser
- [x] FR-014: `content/about/founder.md`, and the photo where it was
- [x] FR-015 to FR-017: unit tests; see [the contract](../contracts/shared-parts.md)
- [x] FR-018 to FR-020, SC-004, SC-005: all 14 pages, the sitemap and the feed compared with the export from `main`
- [x] FR-021: icon and sharing picture opened; every page without its own picture names the new one
- [x] FR-022: dashboard, a project and two previews opened on the server build
- [x] FR-023 to FR-025, SC-001, SC-002, SC-007, SC-008: `tests/e2e/look.spec.ts`, 13 addresses in six combinations
- [x] Edge cases: no JavaScript, forced colors, 200% zoom, reduced motion

## Still open

- [ ] The owner's review, from pictures until spec 015 gives the new site an address
- [ ] Only Chromium was available for the browser checks. Safari and Firefox haven't been tried
