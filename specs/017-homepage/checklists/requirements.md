# Requirements Checklist: The Homepage, with Project Colors

**Purpose**: Record how each requirement was checked before review
**Created**: 2026-12-29
**Feature**: [spec.md](../spec.md)

Checked on static sites and a server build, made from a scratch copy of today's content with invented projects added. The live site and CMS were not touched.

- [x] FR-001 to FR-005: unit tests, and sites with none, one, two, five and eight projects
- [x] FR-006 to FR-012, SC-001: contrast of all ten colors computed; axe on every tab in both themes; the logo's color compared with the band's
- [x] FR-013, FR-014, SC-002, SC-008: every tab at 360, 768 and 1280 pixels in both themes; the page below watched for 19 seconds while the band moved
- [x] FR-015, SC-005: a draft with a logo and screenshot, on a site with eight published projects. Nothing of it was in the finished files, and the pictures of the others were there in two sizes
- [x] FR-016: shown when a published project has no tab
- [x] FR-017 to FR-020, SC-006, SC-007: motion, pause, a picked tab, less motion for 30 seconds, no JavaScript, keyboard
- [x] FR-021, FR-022: unit tests, and a post linked to a published and a draft project
- [x] FR-023: previews opened signed in, and refused signed out
- [x] FR-024: hints read in the CMS
- [x] FR-025: a migration made from the new configuration has no change to projects or What's next
- [x] FR-026: every other page, the sitemap and the feed compared with `main`'s export. Only what spec 016 changed differs
- [x] SC-003, SC-004: the page's code has no project's name in it; the sites above differ only in their content
- [x] SC-009: 15 KB more script and styles before compression, and less HTML
- [x] Edge cases: forced colors, a phrase of 23 characters on a phone

## Still open

- [ ] The owner's review, from pictures until spec 015 gives the new site an address
- [ ] Only Chromium was available for the browser checks. Safari and Firefox haven't been tried
- [ ] No screen reader was available. What it would be told was checked in the page's code
