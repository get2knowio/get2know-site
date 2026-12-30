# Requirements Checklist: The Blog, Posts and About

**Purpose**: Record how each requirement was checked before review
**Created**: 2026-12-30
**Feature**: [spec.md](../spec.md)

Checked on static sites and a server build, made from a scratch copy of today's content with invented posts, projects and an invented founder added. The live site and CMS were not touched.

- [x] FR-001 to FR-007, SC-001: unit tests, and sites with none, one, two, six and thirty posts at three widths in both themes
- [x] FR-008 to FR-012, SC-003: unit tests, and every entry of a post's list opened in a browser
- [x] FR-013, SC-002: the four posts compared, word for word, with `redesign`'s export
- [x] FR-014, FR-015: posts that share a project, a topic, both and neither
- [x] FR-016: sharing pictures present at 1200 by 630, and the studio's for a post without one
- [x] FR-017 to FR-019, SC-004: About with every field, and with only a headline
- [x] FR-020, FR-021, SC-005: a whole update against a stand-in for the hosting, with About published, unpublished and published again
- [x] FR-022, FR-023, SC-007: seen on the pages, and the code of these pages searched for names
- [x] FR-024: previews of About and of a draft post opened signed in, and refused signed out
- [x] FR-025: hints read in the CMS
- [x] FR-026: a migration made from the new configuration has no change to posts or About
- [x] FR-027: homepage, projects, sitemap and feed identical to `redesign`'s export while About is unpublished
- [x] FR-028, SC-008: axe, keyboard, 44-pixel targets, no JavaScript, forced colors, printing, and the look tests of spec 016 on every page
- [x] FR-029, SC-006: the finished files searched for a draft post, a draft project linked to a published post, an unpublished About, and an unpublished change to a published one
- [x] SC-009: about 3 KB more script than `redesign`, compressed, and no shift while loading

## Still open

- [ ] The owner's review, from pictures until spec 015 gives the new site an address
- [ ] Only Chromium was available. Safari and Firefox haven't been tried, and no screen reader was available
