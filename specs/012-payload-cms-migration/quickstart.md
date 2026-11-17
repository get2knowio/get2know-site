# Quickstart & Validation: Payload CMS Migration

Runnable checkpoints that prove the migration works end-to-end. Each maps to spec success criteria. Run locally/in the homelab against a **copy** of production content; the live site is untouched until the final cutover.

## Prerequisites

- Docker + docker-compose (homelab or laptop)
- Node 20+, the `apps/site-shell` workspace
- A PostgreSQL instance (via `deploy/docker-compose.yml`)
- An Authentik application + OIDC client for the CMS
- AWS credentials with permission to deploy to a **static** Amplify app + its S3 bucket
- (Optional) a self-hosted Postiz instance + API key, and n8n

## 1. Stand up the CMS (US1)

```bash
docker compose -f deploy/docker-compose.yml up -d      # app (server) + Postgres
# visit http://localhost:3000/admin
```

**Expect**: `/admin` loads and prompts "Sign in with Authentik"; after SSO you reach the Data Studio. → validates FR-008 (SSO), US1 login.

## 2. Import existing content (FR-006, SC-002)

```bash
npm run -w apps/site-shell import-content              # MDX/JSON → Payload via Local API
npm run -w apps/site-shell verify-slugs                # slugs match the manifest
```

**Expect**: all posts/projects/merch present in the CMS; slug verification passes with zero diffs. → SC-002.

## 3. Author + preview a draft (US1, FR-016)

- In `/admin`, create a post, insert an **Image** and a **PlaylistEmbed** block, save as draft.
- Open **Preview**.

**Expect**: the draft renders with the real site design at a private preview URL; it does **not** appear on the built public site. → FR-003, FR-015, FR-016.

## 4. Build the static site + verify parity (SC-003, SC-004, FR-017)

```bash
npm run -w apps/site-shell build:static               # next build, output:'export' on (site)
npx serve apps/site-shell/out                          # inspect locally
```

**Expect**: every page type renders; run a side-by-side visual diff against the current live site (home, blog index, a post, projects, project detail, merch). Confirm responsive images + blur-up placeholders are present. → SC-003, SC-004, FR-017.

```bash
npm run -w apps/site-shell test:e2e                    # Playwright parity + routing/404/redirect
```

## 5. Deploy to Amplify (static) (FR-005, US3)

```bash
npm run -w apps/site-shell deploy-static               # aws s3 sync out/ → Amplify ingest
```

**Expect**: the new **static Amplify app** serves the site on its default URL; all original URLs resolve; apex→www and normalization redirects work at the CDN layer. → FR-005, FR-013.

## 6. End-to-end publish (US3, SC-006, SC-008)

- Publish an edit in `/admin` (no terminal, no git).

**Expect**: within 10 minutes the change is live; visitors saw no broken/half state during deploy. → FR-004, SC-006, SC-008.

## 7. Social promotion (US5, FR-010) — optional

- With Postiz/n8n configured, publish a post.

**Expect**: promotional posts are scheduled to connected accounts; if Postiz is stopped, publishing still succeeds. → FR-010.

## 8. Backup & restore (FR-011, SC-007)

```bash
# daily pg_dump job installed via deploy/backup/
# restore drill:
pg_restore ... < latest-backup
```

**Expect**: a restore recreates all content intact; backups exist off the CMS host with ~30-day retention. → SC-007.

## Cutover (last step, reversible until done)

Point the production domain at the new static Amplify app, retire the old `WEB_COMPUTE` app, and delete the `content/` tree + retired loaders. The old site serves visitors unchanged up to this switch (FR-012, SC-008).

---

Field shapes: see [data-model.md](./data-model.md). Read/publish guarantees: see [contracts/](./contracts/).
