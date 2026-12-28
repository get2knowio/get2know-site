# Requirements Checklist: Project Fields in the CMS

**Purpose**: Record how each requirement was checked before review
**Created**: 2026-12-28
**Feature**: [spec.md](../spec.md)

Checked against a scratch copy built from the content in this repository, not against the live CMS.

- [x] FR-001 to FR-004, SC-001 to SC-003: tables, saves and exported pages compared before and after
- [x] FR-005 to FR-016: every field saved and read back; the limits and publish rules tried
- [x] FR-017, SC-005: files compared byte for byte; unsafe files refused; signed-out requests refused
- [x] FR-018, FR-019: topic and project order kept; draft project absent from the site
- [x] FR-020 to FR-023: drafts, publishing and restoring for both items
- [x] FR-024: editing screens opened in a browser
- [x] FR-025: an assistant key lists the same seven tools as before, and is refused artwork
- [x] SC-006: contrast calculated for all ten colors
- [x] SC-007: a database dump restored to an identical copy

## Still open

- [ ] SC-004: entering a full project page from the design in the browser is for the owner to try
- [ ] O-2 (up to three topics) and O-3 (the What's next line) use the spec's defaults until the owner rules on them
- [ ] The live CMS's version, database and content have not been seen
