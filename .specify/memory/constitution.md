<!--
Sync Impact Report (2026-07-01):
================================================================================
VERSION CHANGE: 1.1.0 → 2.0.0
BUMP RATIONALE: MAJOR - Backward-incompatible redefinition of two principles to
reflect the pending Payload CMS migration (specs/012-payload-cms-migration):
  - Principle III: content system of record moves from MDX-in-git to a
    self-hosted CMS datastore.
  - Principle V: builds move from Amplify CI/CD to a homelab static build;
    Amplify becomes a static host.
Also added Principle VI (Self-Hosting & Data Ownership) and generalized
Principle I to cover any platform/architecture migration.

MODIFIED PRINCIPLES:
  - I. Migration Integrity → I. Migration & Change Integrity (generalized)
  - III. Content Preservation → III. Content Preservation & Ownership (redefined)
  - V. Deployment & Operations → V. Static Publishing & Operations (redefined)

ADDED SECTIONS:
  - Principle VI. Self-Hosting & Data Ownership

REMOVED SECTIONS: None (Gatsby-specific migration detail generalized, not removed)

TEMPLATES REQUIRING UPDATES:
  ✅ plan-template.md - No change needed (Constitution Check is generic)
  ✅ spec-template.md - No change needed
  ✅ tasks-template.md - No change needed (no principle references)
  ⚠ CLAUDE.md - PENDING: update architecture / source-of-truth / deploy
     description AFTER the spec-012 cutover; editing now would misdescribe the
     current (pre-migration) codebase.

FOLLOW-UP TODOS:
  - Update CLAUDE.md at spec-012 cutover.
  - Active migration tracked in specs/012-payload-cms-migration.
================================================================================
-->

# Get2Know Blog Constitution

## Core Principles

### I. Migration & Change Integrity

**Rule**: All existing content, metadata, URLs, and the visitor-facing experience MUST be preserved
across any platform or architecture migration. Breaking changes to URLs, content rendering, or user
experience are NOT acceptable unless explicitly documented and approved. Every migration MUST be
non-destructive and reversible until cutover: the existing production site MUST continue serving
visitors unchanged until the replacement is validated.

**Rationale**: The blog has been operational since 2020 with established content, audience, and SEO
standing. This principle governed the completed GatsbyJS → Next.js migration and now governs the
pending content-management migration (spec 012). URL structures, search rankings, and content
accessibility must survive every such change to preserve user trust and search standing.

### II. Type Safety & Modern Standards

**Rule**: All new code MUST be written in TypeScript with strict type checking enabled. React
components MUST follow modern patterns (hooks, functional components). No `any` types except where
explicitly justified in migration boundary layers.

**Rationale**: Type safety reduces runtime errors and improves maintainability. Both the frontend and
the self-hosted CMS layer are TypeScript, so end-to-end type safety is achievable and expected.

### III. Content Preservation & Ownership

**Rule**: Content MUST migrate with full fidelity — no rewrites, no broken images or links, and
identical slugs/URLs. The **system of record for content is the project's self-hosted content
management system datastore**, owned and controlled by the project. Because that datastore replaces
git as the system of record, it MUST be backed up on a regular schedule and be restorable. Authoring
MUST NOT require editing files, using a terminal, or operating git.

**Rationale**: Content is a significant, long-lived investment; the system that holds it must be owned
and portable, and authoring must be accessible from any browser. Preservation of the content itself is
non-negotiable; the storage-of-record is what changes.

**Interim state**: Until the spec-012 cutover completes, MDX/JSON files under `content/` remain the
interim source of truth. This principle supersedes the prior rule (v1.x) that those files were
permanently authoritative.

### IV. Progressive Enhancement

**Rule**: Features MUST be migrated incrementally, with each increment independently deployable and
testable. Core capabilities (content authoring, post listing, individual posts, feeds) take precedence
over auxiliary features (analytics, social promotion, playlists).

**Rationale**: Incremental delivery reduces risk, enables faster feedback, and preserves a rollback
path. It allows a minimal viable slice to be validated before later work proceeds.

### V. Static Publishing & Operations

**Rule**: The public site MUST be published as a **static build produced in a project-controlled
environment (the homelab), adjacent to the content datastore**, and served by the hosting provider
(AWS Amplify, in static mode) from the existing domain, DNS, and certificate. Publishing MUST propagate
to the live site automatically, with no manual build, git, or deploy actions by the author. The build
environment — not the hosting provider — reaches the content system, so the CMS is never exposed to the
hosting provider or the public internet.

**Rationale**: Building next to the datastore removes hosting-provider build constraints, keeps an
internal-only CMS private, retains DNS/certificate ownership in AWS, and yields a fast, cache-friendly
static public site. This supersedes the prior rule (v1.x) that Amplify built the application via CI/CD.

### VI. Self-Hosting & Data Ownership

**Rule**: Core content and authoring infrastructure MUST be self-hosted on project-controlled
infrastructure, with no third-party SaaS dependency for content storage or the authoring interface.
Administrative access MUST be gated by the project's single-sign-on identity provider and MUST NOT be
publicly reachable. Third-party services MAY be used for content delivery (CDN/static hosting) and
auxiliary functions (e.g., social scheduling), but MUST NOT hold the system of record.

**Rationale**: Owning the content system guarantees portability and eliminates vendor lock-in for the
data that matters most. Gating administration behind existing SSO, and keeping it off the public
internet, provides security without bespoke auth code.

## Technology Stack

**Presentation & static generator**: Next.js 16 (App Router) with React 19 — the existing frontend is
preserved for exact visual parity and reused to produce the static build.
**Language**: TypeScript 5+ with strict mode.
**Content management**: Self-hosted headless CMS (Payload) with a PostgreSQL datastore — the system of
record for blog, projects, and merch content and media.
**Publishing**: Static export produced in the homelab; deployed to AWS Amplify (static hosting) via an
S3 hand-off.
**Authentication**: Authentik (OIDC) for single-sign-on admin access.
**Styling**: Tailwind CSS with Shadcn UI — existing design preserved exactly; no visual changes.
**Social**: Self-hosted Postiz for optional publish-time social scheduling.
**Hosting / DNS**: AWS Amplify (static mode); Route 53 and ACM retained.

**Migration-only dependencies** (used during the one-time import, not at runtime):
- `gray-matter` — parse existing frontmatter during import.

**Constraints**:
- Exact visual parity and unchanged URLs are hard gates (see Principles I, III).
- A static export precludes runtime middleware, so redirect/URL-normalization logic MUST be provided at
  the CDN/host layer rather than the application.
- Content feeds (RSS) and analytics integration MUST be preserved as capabilities.

## Migration Workflow

Active platform and architecture migrations are governed through the Spec Kit process under `specs/`.

**History**: The GatsbyJS → Next.js migration (specs 001–011) is complete. The active migration is the
Payload CMS migration (`specs/012-payload-cms-migration`), which shifts the content system of record and
the build/deploy model per Principles III and V.

**Testing Strategy**:
- Visual regression / parity checks comparing the new output against the current live site.
- Content validation: all content renders correctly, no broken images or links, slugs/URLs unchanged.
- Build verification: successful static builds in the homelab and successful deploys to the static host.
- Backup-restore verification for the content datastore.
- Manual testing for critical user journeys (authoring, publishing, admin access).

**Rollback Plan**: The existing production site remains live and unchanged until the replacement pipeline
is fully validated; cutover is the last step and is reversible up to that point.

## Architectural Decisions

Durable decisions captured for future reference.

### Project Structure

**Decision**: Monorepo with the Next.js application at `apps/site-shell/`; the CMS installs into that
application (admin and API under a dedicated route group).

**Rationale**: Keeps presentation and content management in one codebase (shared types, single build),
while isolating the admin surface so it can be excluded from the public static export.

### Content Location

**Decision**: Content is managed in the self-hosted CMS datastore, which is the system of record. During
the spec-012 migration, content is imported from the existing `content/` files; after cutover, the
`content/` tree is retired.

**Rationale**: Content ownership and browser-based authoring require a datastore rather than files in the
repository. The frontend remains the sole renderer, preserving exact parity.

### Publishing & Deployment

**Decision**: The homelab builds the static site (reading from the CMS) and hands the output to AWS
Amplify via S3; Amplify serves it as static content. Redirect logic moves to the CDN/host layer.

**Rationale**: Building beside the datastore keeps the CMS private and removes hosting-provider build
limits; static delivery is fast and cheap; DNS/certificate ownership stays in AWS.

### Routing Patterns

**Decision**: URL normalization with strict redirect handling is preserved, but enforced at the CDN/host
layer once the site is static.

**Rules**:
- Slugs MUST be lowercase and identical to today's URLs.
- Permanent redirects for case mismatches and apex → www; trailing-slash normalization preserved.
- Custom 404 handling preserved.

**Rationale**: Consistent URLs preserve SEO and link equity; static delivery moves enforcement from the
application to the edge.

### Testing Strategy

**Decision**: Playwright for E2E tests located in `apps/site-shell/tests/`.

**Scope**: content rendering and parity verification, navigation and routing, 404/redirect behavior,
and critical authoring/publishing journeys.

## Governance

**Amendment Process**: Constitution changes require documentation of rationale, a version bump per
semantic versioning, and updates to dependent templates/specifications.

**Compliance Verification**: All feature specifications and implementation plans MUST reference
applicable constitution principles. Tasks that violate principles require explicit justification in the
plan's Complexity Tracking section.

**Version Control**: Constitution version follows semantic versioning:
- MAJOR: Principle removal, backward-incompatible redefinition, or fundamental governance change.
- MINOR: New principle addition, expanded guidance, or new mandatory sections.
- PATCH: Clarifications, typo fixes, non-semantic refinements.

**Version**: 2.0.0 | **Ratified**: 2025-12-15 | **Last Amended**: 2026-07-01
