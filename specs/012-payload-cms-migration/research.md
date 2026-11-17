# Phase 0 Research: Payload CMS Migration

All spec-level ambiguities were resolved in the `/speckit-clarify` session (rich-text body, draft preview, image fidelity, backup cadence). This document records the **technical** decisions that shape the design. No `NEEDS CLARIFICATION` items remain.

## 1. CMS platform & deployment model

**Decision**: Self-hosted **Payload 3** installed *into* the existing Next.js app, backed by **PostgreSQL**, run in the homelab via docker-compose (app server + Postgres).

**Rationale**: Payload is Next-native, so the current frontend is preserved and the CMS shares the same codebase, types, and build. Its **Local API** lets the static build read content in-process (no HTTP round-trip). MIT-licensed with free community OIDC plugins — avoids the paid-SSO gating that ruled out Directus/Strapi for this use case. Postgres gives typed schema + migrations and is already comfortable in the homelab.

**Alternatives considered**: Directus (prebuilt image, but SSO now paid); Strapi (SSO paid, heavier); WordPress-headless (would require rebuilding the bespoke frontend as a theme to hit parity — wrong tool for a preserved design); git-based CMSes (Sveltia/Keystatic — rejected earlier: draft/MDX/image friction and, for Keystatic, an Amplify build OOM traced to whole-project file tracing).

## 2. Static export from a Payload-in-Next app

**Decision**: Isolate Payload's admin + API in an `app/(payload)/` **route group** and export only the `app/(site)/` group with `output: 'export'`. The homelab runs the full app as a server (admin works); the publish build produces a static `out/` of the public routes, fed by the **Local API**.

**Rationale**: Payload's admin needs a live server; a whole-app static export would break it. Route groups let the same repo serve both roles — a server in the homelab and a static snapshot for Amplify.

**Alternatives considered**: Split into two repos/apps (more moving parts, loses shared types/Local API); keep SSR on Amplify (defeats the purpose — reintroduces the build-in-cloud + reachability problems).

## 3. Image fidelity under static export

**Decision**: Preserve responsive/optimized images **and** blur-up placeholders (clarify Q3 = full parity). Media are Payload uploads on homelab disk; the existing build-time dimension/blur logic is adapted to read from Payload media, and a static image loader (or `images.unoptimized` with pre-generated sizes) emits responsive assets into `out/`.

**Rationale**: Blur-up and responsive images are part of both the visual-parity (SC-003) and performance (SC-004) gates. The current pipeline already computes dimensions/blur at build, so this is an adaptation, not a rebuild.

**Alternatives considered**: Ship raw images / drop blur (simpler, rejected by Q3); rely on Next's default image optimizer (needs a running server — incompatible with static export).

## 4. Admin authentication

**Decision**: **OIDC via a community Payload plugin** against Authentik (native "Sign in with Authentik"), with the admin reachable **only** through the homelab reverse proxy. Optionally add Authentik **forward-auth** as a second perimeter gate.

**Rationale**: Delivers true seamless SSO for free (Payload official SSO is paid). Keeps admin private per Principle VI and FR-008. Forward-auth alone would leave a second local login; native OIDC avoids that.

**Alternatives considered**: Payload local login behind forward-auth (extra login, acceptable but worse UX); custom header-trust extension (DIY auth, spoofing footgun); Directus (its OIDC is paid — the reason we're here).

## 5. Content migration (one-time)

**Decision**: A Node script using Payload's **Local API** reads `content/**/*.mdx` + `content/merch/products.json`, parses frontmatter (`gray-matter`), converts Markdown bodies into the rich-text (Lexical) representation with registered blocks, uploads matching images into Media, and writes rows. Slugs are preserved exactly and verified against the existing manifest.

**Rationale**: Local API bypasses HTTP/auth for a fast, transactional import. Current bodies are plain Markdown, so Markdown→rich-text conversion is lossless (clarify Q1). URL preservation is a hard gate (FR-006, SC-002).

**Alternatives considered**: Manual re-entry (error-prone, violates FR-006); REST import (slower, needs auth).

## 6. Publish → deploy hand-off to Amplify

**Decision**: A **new static (`WEB`) Amplify app** receives the build via **S3** (`aws s3 sync out/` → Amplify ingests, or one-shot `start-deployment`). The custom domain moves to the new app; **DNS/cert stay in Route 53 / ACM**.

**Rationale**: Amplify manual/S3 deploys are **not supported on SSR (`WEB_COMPUTE`) apps** — the current app can't be reused for prebuilt static. A static app keeps Amplify's CDN, atomic deploys, rollback, and the existing domain while builds happen in the homelab.

**Alternatives considered**: Commit built HTML to a git branch + no-op Amplify build on the current app (keeps the app but pollutes git with artifacts and keeps the SSR platform); raw S3+CloudFront (loses Amplify conveniences, forces DNS apex rework); Cloudflare Pages (leaves AWS — user chose to stay AWS-native).

## 7. Redirects / URL normalization

**Decision**: Move the app's middleware/"Proxy" logic (apex→www, case/trailing-slash) to the **CDN/host layer** (Amplify redirect rules / CloudFront), because `output: 'export'` does not support Next middleware.

**Rationale**: Static export drops runtime middleware; URL-normalization behavior is a hard requirement (FR-013) and must be preserved at the edge.

**Alternatives considered**: Keep middleware (incompatible with static export); pre-generate redirect HTML (brittle).

## 8. Social promotion (Postiz)

**Decision**: A Payload `afterChange` hook on publish notifies **n8n** (self-hosted), which composes per-platform captions (optionally AI) and calls the **Postiz** public API to schedule posts. The social step is decoupled — its failure never blocks or rolls back the site publish (FR-010).

**Rationale**: n8n gives flexible per-platform/AI captioning with ready-made WordPress/RSS→Postiz templates as references. Decoupling honors FR-010's independence requirement.

**Alternatives considered**: Direct Payload-hook → Postiz call (fine for plain captions, less flexible for AI/per-platform); manual cross-posting (the status quo being replaced).

## 9. Backup strategy

**Decision**: Automated `pg_dump` **daily**, retained ~30 days, copied **off the CMS host** (clarify Q4). A restore test validates SC-007.

**Rationale**: The datastore replaces git as the system of record (Principle III); daily off-host backups protect against host loss for an infrequently-updated blog.

**Alternatives considered**: Per-publish snapshots (more granular, more moving parts); weekly (too coarse for a system of record).
