# Feature Specification: Payload CMS Migration

**Feature Branch**: `012-payload-cms-migration`
**Created**: 2026-07-01
**Status**: Draft
**Input**: User description: "Create a spec for this payload CMS migration"

## Overview

Replace the current author workflow — hand-editing MDX/JSON files in git and pushing to trigger an Amplify build — with a self-hosted, web-based content management system. Content moves from files in the repository into a datastore the owner controls. The public site keeps its exact look, feel, and URLs, but is now produced as a static build (run next to the CMS) and served by the existing hosting/domain. Publishing becomes a browser action that both updates the live site and can promote the post on social media.

The intent is operational, not visual: **nothing about what visitors see changes**; everything about how the owner authors and publishes does.

## Clarifications

### Session 2026-07-01

- Q: How should the post body be represented in the CMS? → A: Structured rich-text field with registered component blocks (Image, PlaylistEmbed); existing plain-Markdown bodies import without loss.
- Q: Can the author preview draft/unpublished content? → A: Yes — in-CMS live preview rendered by the homelab server using the real site design, before publishing.
- Q: Must the migrated site preserve responsive/optimized images and blur-up placeholders? → A: Yes — preserve current behavior fully (part of the visual-parity and performance gates).
- Q: What backup cadence and retention for the content datastore? → A: Daily automated backups, ~30-day retention, stored off the CMS host.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Manage content in a web CMS (Priority: P1)

As the site owner, I open a web administration interface, sign in, and create or edit a blog post (or project, or merch item) using form fields and a content editor — without touching a text editor, the filesystem, or git.

**Why this priority**: This is the core reason for the migration. It removes the current file-edit-commit-push loop and makes content management accessible from any device with a browser.

**Independent Test**: Sign in to the admin interface, create a new blog post with a title, date, description, hero image, and body, and save it. Confirm the entry persists and appears in the content list. Delivered value: content can be authored entirely in the browser.

**Acceptance Scenarios**:

1. **Given** an authenticated author, **When** they create a blog post and fill required fields, **Then** the post is saved and listed in the CMS.
2. **Given** an existing post, **When** the author edits a field and saves, **Then** the change persists and is reflected on next publish.
3. **Given** a post being drafted, **When** the author marks it as a draft, **Then** it is excluded from the published public site until un-drafted.
4. **Given** a draft, **When** the author opens preview, **Then** it renders with the real site design without being published or exposed publicly.

---

### User Story 2 - Visitors experience no change (Priority: P1)

As a site visitor, I browse the blog, projects, and merch pages and see the identical design, content, and URLs I saw before the migration, with the same (or better) load speed.

**Why this priority**: The blog has an established audience, SEO standing, and a bespoke design. Per project constitution (Migration Integrity), breaking URLs, rendering, or the visitor experience is unacceptable. Parity is a hard gate on the whole migration.

**Independent Test**: Compare the migrated site against the current site page-by-page (home, blog index, each post, projects, merch). Confirm identical appearance, working links, and unchanged URLs. Delivered value: migration is invisible to the audience.

**Acceptance Scenarios**:

1. **Given** any current public URL, **When** it is requested on the migrated site, **Then** it resolves to the same content (no 404s, no redirects to different paths).
2. **Given** any page type, **When** rendered on the migrated site, **Then** it is visually indistinguishable from the current site.
3. **Given** the migrated site, **When** page load is measured, **Then** performance is equal to or better than the current site.

---

### User Story 3 - Publish without manual build or deploy (Priority: P2)

As the site owner, when I publish content in the CMS, the live site updates on its own — I never run a build command, push to git, or operate a deploy console.

**Why this priority**: Automating publish is the payoff that makes the CMS worthwhile day-to-day. It is valuable but depends on P1 (content exists) and P2 (site renders correctly) being in place first.

**Independent Test**: Publish a change in the CMS and, without any further action, observe the live public site reflect that change within the expected propagation window.

**Acceptance Scenarios**:

1. **Given** a saved change, **When** the author clicks Publish, **Then** the live site reflects the change automatically within the expected time window.
2. **Given** a publish in progress, **When** the author views the site before completion, **Then** they see the previous version intact (no partial/broken state).

---

### User Story 4 - Private, SSO-gated administration (Priority: P2)

As the operator, I require that the admin interface is reachable only through my existing single-sign-on identity provider and is never exposed to the public internet.

**Why this priority**: The CMS holds edit rights to the whole site; access must be controlled through the identity system already used for other self-hosted services. Security-critical, but distinct from the core authoring capability.

**Independent Test**: Attempt to reach the admin interface without authenticating — access is denied. Authenticate via the identity provider — access is granted. Confirm the admin interface is not resolvable from the public internet.

**Acceptance Scenarios**:

1. **Given** an unauthenticated request to the admin interface, **When** it is made, **Then** access is denied and the user is directed to sign in.
2. **Given** a valid identity-provider session, **When** the author opens the admin interface, **Then** they are granted access.
3. **Given** the public site, **When** a visitor browses it, **Then** no administrative interface or content datastore is reachable from it.

---

### User Story 5 - Automatic social promotion on publish (Priority: P3)

As the site owner, when I publish a post, promotional posts are automatically scheduled to my connected social accounts, so I don't manually cross-post.

**Why this priority**: A valuable convenience that builds on the publish pipeline, but the site and CMS are fully usable without it. Can be deferred without blocking the migration.

**Independent Test**: Publish a post and confirm that corresponding social posts are scheduled to the connected accounts without manual steps.

**Acceptance Scenarios**:

1. **Given** connected social accounts, **When** a post is published, **Then** promotional posts are scheduled automatically.
2. **Given** the social scheduler is unavailable, **When** a post is published, **Then** the site still publishes successfully and the social step fails independently without blocking publication.

---

### Edge Cases

- **CMS/homelab offline**: If the content system or build environment is down, the live public site continues serving visitors unchanged; only authoring and publishing are temporarily unavailable.
- **Publish failure mid-run**: A failed build or deploy must not leave the live site in a broken or half-updated state; the previous version remains served.
- **Content datastore loss**: The datastore is now the system of record (git no longer is); it must be restorable from backup.
- **Draft leakage**: Draft content must never appear on the public site or in feeds/sitemaps.
- **Redirect continuity**: Redirect behavior currently provided by the running app (e.g., apex → www) must continue to work after the site becomes static.
- **Migration fidelity**: Existing content with special formatting, embedded media, or images must migrate without loss, broken links, or altered slugs.
- **Rollback need**: If the new pipeline proves faulty during migration, the existing site must remain the live source until the new one is validated.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: An authorized author MUST be able to create, edit, and delete blog posts, projects, and merch items through a web-based administrative interface, with no file editing, terminal, or git operations required.
- **FR-002**: The content model MUST capture every field currently in use, including — Blog posts: title, date, description, hero image (source, alt text, caption, focal point), body, draft flag; Projects: name, status, summary, tags, links (label/URL/type), hero image, display order, tier; Merch items: name, slug, short description, long description, price display, hero image, gallery images, status, sort order.
- **FR-003**: The system MUST support a draft state that keeps content hidden from the public site (and from any feeds or sitemaps) until it is published.
- **FR-004**: Publishing content MUST update the live public site automatically, with no manual build, git, or deploy actions by the author.
- **FR-005**: The public site MUST remain a static, fast site served from the existing domain (www.get2know.io) with all current URLs unchanged.
- **FR-006**: All existing content MUST be migrated with full fidelity — no content rewrites, no broken images or links, and identical slugs/URLs to today.
- **FR-007**: The public site's visual design and layout MUST be preserved exactly; the migration MUST NOT introduce visual or layout changes.
- **FR-008**: Access to the administrative interface MUST require authentication through the owner's existing single-sign-on identity provider, and the interface MUST NOT be publicly accessible.
- **FR-009**: The content management system MUST be self-hosted on infrastructure the owner controls, and content MUST be stored in a datastore the owner controls (no third-party SaaS dependency for content storage).
- **FR-010**: Publishing MUST be able to trigger automatic scheduling of promotional social media posts to connected accounts; failure of this step MUST NOT block or roll back the site publish.
- **FR-011**: The content datastore MUST be backed up automatically at least daily, retained ~30 days, and stored off the CMS host; backups MUST be restorable, as the datastore becomes the system of record in place of git.
- **FR-012**: The migration MUST be non-destructive and reversible until cutover — the existing live site MUST continue serving visitors unchanged until the new pipeline is validated.
- **FR-013**: Redirect and URL-normalization behavior currently provided by the application (e.g., apex → www, case/trailing-slash handling) MUST continue to function after the site becomes static.
- **FR-014**: The build that produces the public site MUST run in the owner's environment (adjacent to the content datastore), so the content system never needs to be reachable from the external hosting provider.
- **FR-015**: Post bodies MUST be authored in a structured rich-text editor, with reusable components (Image, PlaylistEmbed) available as insertable content blocks. Existing plain-Markdown bodies MUST import into this representation without loss.
- **FR-016**: The system MUST let an authenticated author preview draft/unpublished content rendered with the real site design, without publishing it and without exposing it on the public internet.
- **FR-017**: The published static site MUST preserve the current image treatment — responsive/optimized images and blur-up placeholders — so visual parity (SC-003) and performance (SC-004) are maintained.
- **FR-018**: The published static site MUST continue to generate the content feed(s) (RSS) and sitemap it provides today; draft content MUST be excluded from both (reinforces FR-003).
- **FR-019**: The existing web analytics integration MUST be preserved on the published static site, so measurement continuity is maintained through the migration.

### Key Entities *(include if feature involves data)*

- **Blog Post**: A published article. Attributes: title, publish date, description, hero image reference, body content (structured rich text with insertable component blocks — Image, PlaylistEmbed), draft flag, derived slug/URL.
- **Project**: A portfolio entry. Attributes: name, status, summary, tags, external links, hero image, ordering, tier.
- **Merch Item**: A product display entry (no checkout). Attributes: name, slug, short/long descriptions, price display, hero image, gallery images, availability status, sort order.
- **Media Asset**: An uploaded image referenced by posts, projects, or merch; retains alt text and is emitted into the published site.
- **Author / Identity**: A person authorized to manage content, authenticated through the external identity provider.
- **Publication Event**: The act of publishing, which triggers the site rebuild/deploy and (optionally) social scheduling.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The owner can author and publish a new blog post entirely in a browser — with zero terminal or git steps — in under 5 minutes of active effort. (End-to-end propagation to the live site is governed by SC-006.)
- **SC-002**: 100% of existing blog posts, projects, and merch items are present on the migrated site at their original URLs — zero broken links and zero URL changes versus the current sitemap.
- **SC-003**: Every page type (home, blog index, blog post, projects, project detail, merch) is visually indistinguishable from the current site in side-by-side review.
- **SC-004**: Public page load performance is equal to or better than the current site (no regression in perceived load time or Core Web Vitals).
- **SC-005**: There are zero unauthenticated paths to the administrative interface, and the interface is not resolvable from the public internet.
- **SC-006**: A published change appears on the live public site automatically within 10 minutes, with no manual author intervention.
- **SC-007**: A restore test from a daily backup succeeds, recovering all content intact, with backups retained ~30 days off the CMS host.
- **SC-008**: Visitors experience zero downtime and no visible disruption throughout the migration, up to and including cutover.
- **SC-009**: When enabled, publishing a post results in promotional social posts being scheduled to all connected accounts with no manual steps.

## Assumptions

- **Content scope**: All three current content types — blog, projects, and merch — are in scope for management in the new CMS (they are all currently file-based). Merch remains display-only (no checkout), as today.
- **Frontend preserved**: To guarantee exact visual parity (SC-003, FR-007), the current site's rendering/frontend is preserved and reused as the static generator; the migration changes the *content source*, not the presentation.
- **Single primary author**: The owner is the primary (effectively sole) author; multi-user editorial workflows and granular roles are not required.
- **Homelab availability model**: The CMS and build run in the owner's homelab. Homelab downtime affects only authoring/publishing, never the live site (which is served independently by the hosting provider).
- **Chosen implementation approach** (elaborated in the plan, recorded here for context): a self-hosted headless CMS (Payload) with a PostgreSQL datastore in the homelab; the existing Next.js frontend reused to produce a static export; the static output published to AWS Amplify (as a static host) via S3; single sign-on via the existing Authentik identity provider; social scheduling via a self-hosted Postiz instance. These are technology choices, not requirements — the requirements above are stated in capability terms.

## Dependencies

- Existing AWS domain, DNS, and TLS certificate (Route 53 / ACM) — retained through the migration.
- The owner's existing single-sign-on identity provider.
- Homelab infrastructure capable of running the CMS, its datastore, and the build.
- A self-hosted social scheduling service, for the social-promotion story (US5) only.

## Out of Scope

- Any redesign or visual/layout change to the public site.
- New content types beyond the current blog, projects, and merch.
- Multi-user editorial workflows, approvals, or role hierarchies.
- E-commerce/checkout for merch (it remains display-only).
- Migration of the public site to a different hosting provider (hosting stays with the current provider, in static mode).

## Constitution Alignment

This migration **upholds** Migration & Change Integrity (I), Type Safety (II), Progressive Enhancement (IV) — it is incremental and non-destructive with a rollback path — and Content Preservation & Ownership (III).

The constitution was **amended to v2.0.0** to reflect this migration, so the plan's Constitution Check aligns:

- **Principle III (Content Preservation & Ownership)** — redefined: the self-hosted CMS datastore is now the system of record; MDX/JSON files remain the interim source of truth until cutover, then are retired.
- **Principle V (Static Publishing & Operations)** — redefined: the build runs in the homelab adjacent to the datastore, and Amplify serves pre-built static output.
- **Principle VI (Self-Hosting & Data Ownership)** — added: content/authoring infrastructure is self-hosted, SSO-gated, and never publicly reachable.
