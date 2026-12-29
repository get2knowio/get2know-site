# Requirements Checklist: Safe Announcing

**Purpose**: Record how each requirement was checked before review
**Created**: 2026-12-28
**Feature**: [spec.md](../spec.md)

Checked with the real server on a scratch copy built from the content in this repository, sending updates to a stand-in for AWS. The live CMS and Amplify were not touched.

- [x] FR-001 to FR-003, SC-001: ten linked drafts with images and artwork, then a search of the finished files
- [x] FR-004: previews, image list, record and status tried signed out and with an assistant's key
- [x] FR-005: a homepage project taken down; its card and text gone from the files
- [x] FR-006 to FR-011, SC-002: every kind of detail planted in unit tests; a name also in a full update; dates after migration, publish, clearing and copying
- [x] FR-012: publish, draft, unpublish, delete, restoring a version, and What's next and About
- [x] FR-013, FR-014, SC-005: a dozen kinds of change with an assistant's key
- [x] FR-015: server restarted during an update, and while idle
- [x] FR-016: sharing after a failed deploy, a second publish, and with sharing off
- [x] FR-017 to FR-021, SC-006: dashboard opened in a browser during a stop; findings absent from the log
- [x] SC-003: all pages, the sitemap and the feed compared before and after
- [x] SC-007: about 0.1 seconds

## Still open

- [ ] SC-004's ten minutes depends on Amplify and the homelab, and can only be timed on the live CMS
- [ ] The live CMS's version, database and content have not been seen
