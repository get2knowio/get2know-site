# Deploy / publish runbook (spec 012 — Payload CMS migration)

Operator runbook for the get2know.io publish pipeline after the Payload CMS
migration. The architecture:

- **Homelab**: self-hosted **Payload 3 + Postgres** run the *editing server*
  (`deploy/docker-compose.yml`). This is the system of record.
- **On publish**: the app builds a **static export** and syncs it to a **STATIC
  AWS Amplify app** via an S3 ingest bucket. DNS/cert stay in Route53/ACM.
- **Social**: publish optionally pings n8n → Postiz (fully decoupled; the site
  publish never depends on it — see `n8n/publish-to-postiz.json`).
- **Backups**: daily `pg_dump` kept off-host ~30 days (`deploy/backup/`).

The steps below are executed **by the operator**; they are not automated by this
change. Do them in order — cutover (step 6) is reversible until the last move.

---

## 1. Provision the STATIC Amplify app + S3 ingest bucket

- Create a **new Amplify app of type WEB (static)** — NOT `WEB_COMPUTE`.
  Manual / S3-based deploys (`aws s3 sync out/`) are only supported on a static
  Amplify app; the current `WEB_COMPUTE` app cannot ingest a pre-built `out/`.
- Create (or reuse) the **S3 ingest bucket** referenced by `DEPLOY_S3_BUCKET`.
- Keep **Route53 hosted zone + ACM certificate** as-is. Do NOT move the custom
  domain onto the new app yet — that happens at cutover (step 6).
- The edge redirect/rewrite rules in
  [`deploy/amplify-redirects.json`](./amplify-redirects.json) (apex→www 301,
  asset passthrough, trailing-slash normalization, real-404 handling) replace
  the Next middleware the static export drops. **They are pushed automatically
  by `deploy-static` on every publish** — see step 4. Do not hand-edit them in
  the Amplify console; the next publish overwrites whatever is there.
- Create the **publish IAM user** (`get2know-static-deploy`) and attach
  [`deploy/iam-static-deploy-policy.json`](./iam-static-deploy-policy.json) as an
  **inline** policy of the same name, scoped to the one bucket and the one app so
  it can't reach the `WEB_COMPUTE` app or any other Amplify app. Its access key
  pair becomes `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` on the CMS
  deployment.
  > `amplify:UpdateApp` needs its own statement: it acts on the **app** resource
  > (`apps/<id>`), which the deploy statement's `apps/<id>/*` does not match.

> This repo is **private**, so concrete account/app/bucket ids are inlined here
> and in the authoring skill. If it is ever made public, replace them with
> placeholders first — secrets themselves (keys, `PAYLOAD_SECRET`) are never
> stored here regardless.

## 2. Stand up the homelab editing server

```bash
cp apps/site-shell/.env.example deploy/.env    # fill in secrets
docker compose -f deploy/docker-compose.yml up -d
```

- Put the **homelab reverse proxy + Authentik forward-auth** in front of
  `/admin` and `/api`. These MUST NOT be publicly resolvable.
- Set **`PAYLOAD_PUBLIC_SERVER_URL` to the origin the editor's browser uses**
  (the reverse-proxy hostname). Live Preview frames `<that origin>/preview/…`
  and the preview page ignores `postMessage`s from any other origin, so a stale
  `localhost` value leaves the preview pane blank.
- The app port binds to `127.0.0.1:3000` (see compose); only the reverse proxy
  should reach it.
- **Confirm** the admin is private: from outside the homelab, `/admin` and
  `/api` should NOT resolve/authenticate. Verify before importing content.

## 3. Import existing content

```bash
npm run -w apps/site-shell import-content
npm run -w apps/site-shell verify-slugs
```

`import-content` loads the existing `content/` tree into Payload;
`verify-slugs` confirms every post keeps its historical URL (slug manifest).
Fix any slug drift before publishing.

## 3b. Draft preview (FR-016)

Drafts render on the editing server only, at their own routes:

- `/preview/blog/<slug>` · `/preview/projects/<slug>` — the latest draft version
  in the real site design. These back both the admin's **Live Preview** pane and
  its **Preview** button, and re-render on every request so a draft is never
  served stale. They need a CMS sign-in; anyone else is sent to the login page,
  whether or not there is a draft at the address (spec 014).
- The published routes (`/blog/<slug>`) serve **published content only** and 404
  on an unpublished slug, on the editing server as well as on Amplify.

`scripts/build-static.ts` stashes `app/(site)/preview/` (alongside the
`(payload)` admin group) for the duration of the export, so preview routes and
draft content cannot reach `out/`. Verify after a build: `out/preview` must not
exist.

## 4. Publish flow

> **Off until the redesign is launched.** An image made from the `redesign`
> branch has `DISABLE_PUBLISH_PIPELINE=1` (`deploy/Dockerfile`), so that the new
> design can be tried with real content. Publishing then shows on this server
> only: no build runs, nothing is sent to AWS or shared, and `deploy-static`
> refuses to run. The dashboard says so. A project published meanwhile doesn't
> count as announced. Everything published by launch goes live with the first
> update after the switch is taken out.

On publish the app runs, in order:

```bash
npm run -w apps/site-shell build:static   # STATIC_EXPORT=1 next build -> out/
npm run -w apps/site-shell deploy-static  # aws s3 sync out/ -> Amplify ingest
```

- The same runs when something public is unpublished or deleted. Saving a draft
  runs nothing.
- `build:static` emits a fully static `apps/site-shell/out/`, then **checks it**
  for any project that hasn't been announced: its name, address, repository and
  images (spec 014). If it finds one it deletes `out/` and exits with code 3, and
  the CMS dashboard says what was found and where. `deploy-static` refuses to
  send a site that hasn't passed.
- An update that is waiting or running survives a restart of the CMS. The state
  is in the `site_update` table; the dashboard shows it, and so does
  `GET /api/publish-status` for someone signed in.
- `deploy-static` syncs `out/` to the Amplify static app (via the S3 ingest
  bucket / Amplify deploy API), then pushes the redirect rules with
  `amplify:UpdateApp` **before** starting the deployment, so the rules are live
  when the new content lands. It then waits until Amplify has finished
  (`amplify:GetJob`), and only after that is a new post shared.

### Redirect rules are generated per page — they have to be

`deploy-static` expands the `{"_generated":"trailing-slash"}` slot in
`amplify-redirects.json` into one `301` per exported page
(`lib/build/amplify-rules.ts`, covered by `tests/unit/amplify-rules.test.ts`).
That looks redundant but is forced: **Amplify cannot express a generic
trailing-slash strip.**

| attempt | result |
| --- | --- |
| `/<*>/` → `/<*>` | rejected: *"The wildcard pattern in custom rules expression is invalid when followed by a `/`"* |
| `</^(.*)\/$/>` → `/<*>` | accepted, but never fires — a regex source does **not** substitute its capture group into the target |
| one rule per page | works |

Two related gotchas, both verified live against the app:

- The **regex sources match the path *without* its leading slash** — that is why
  the asset-passthrough pattern has no leading `/`.
- The catch-all status must be **`404-200`**, which despite the name serves the
  target body with a **true 404**. Status `404` instead performs a 302 to
  `/404.html` which then returns **200** — a soft-404 that crawlers index as
  real content — and omitting the rule yields a 404 with an **empty body**.

If `UpdateApp` fails, `deploy-static` still starts the deployment (content
matters more than URL normalization) and then exits with code 4 and an explicit
error. **Do not ignore that exit code**: it means the live site has fresh content
on stale rules. Re-run `deploy-static` to reconcile.
- **Atomic swap + propagation**: Amplify serves the previous deployment until
  the new one is fully ingested, then swaps atomically — visitors never see a
  half-published site. Expect **≤ 10 min** end-to-end propagation to the CDN
  edge after `deploy-static` completes.

## 5. The two builds — why they must not share a directory

Next's `output: 'export'` is a **global** setting, but the `app/(payload)/`
admin route group requires a running server and **cannot be statically
exported**. The two builds have conflicting needs from one Next config:

- The **homelab server build** (`build`) keeps the full app incl. `/admin`.
- The **public static build** (`build:static`) must **exclude** the `(payload)`
  group, or `next build` with `output: 'export'` will fail on the server-only
  admin routes.

**Resolved** by approach (a): `scripts/build-static.ts` relocates the
server-only trees for the duration of the export and always restores them
(including on error and SIGINT/SIGTERM), and self-heals a half-stashed tree left
by a killed build. Verified: `out/` contains the public site with **no**
`out/admin` and **no** `out/preview`.

### ⚠️ The publish landmine (fixed — do not regress)

`build:static` runs **inside the live serving container** via the publish hook,
so the two builds also compete for Next's output directory. Setting only the
export's `distDir` is **not** sufficient:

> **Next 16's Turbopack builder clears and rewrites `.next` on every build,
> whatever `distDir` says.**

Measured on this image: one `build:static` changed `.next/BUILD_ID` and cut
`.next/static/chunks` from **79 to 15** while `next start` was serving from it.
`next-server` holds its build manifest in memory, so every page kept referencing
chunk filenames that no longer existed — CSS still loaded, every JS chunk
**500**'d, React never hydrated, and the site rendered as a **blank dark page**
until the container was recreated. The healthcheck stayed green throughout: `/`
returns 200, only its subresources fail.

The guard is therefore inverted — see `lib/build/dist-dirs.mjs`:

| build | `distDir` | role |
| --- | --- | --- |
| server (`build`) | `.next-server` | what `next start` serves; no other build writes here |
| static (`build:static`) | `.next-static` → normalized to `out/` | the Amplify payload |
| — | `.next` | disposable Turbopack scratch; **nothing serves it** |

**Never point the server build back at `.next`.** `tests/unit/dist-dirs.test.ts`
asserts this. `build-static.ts` also stashes `.next-server/types/` during the
export: Next appends `<distDir>/types/**/*.ts` to `tsconfig.json`'s `include`
and never removes the old entry, so the export would otherwise type-check the
server's generated `validator.ts`, which imports the very `(payload)` route it
just stashed.

## 6. Cutover

> **The premise of the old plan was wrong.** It said "reversible until done" and
> "roll back by pointing DNS back". You cannot: **an Amplify custom domain can be
> associated with only ONE app at a time**, so moving `get2know.io` means
> *deleting* the association on the `WEB_COMPUTE` app before creating it on the
> static app. Rolling back means doing that same delete/create in reverse, at the
> same cost. There is no fast undo, and there is an unavoidable outage window.
>
> Everything therefore hinges on **verifying before you start phase B**. Phases A
> and B1 touch nothing in production; from B2 onward you are committed.

Concrete ids: static app `<AMPLIFY_APP_ID>` (`get2know-static`, WEB) · old app
`<OLD_AMPLIFY_APP_ID>` (`get2know.io`, WEB_COMPUTE) · hosted zone `<HOSTED_ZONE_ID>`.

### Phase A — prove the pipeline (no production impact)

0. **Ship the CMS image first.** `deploy-static.ts` runs *inside* the CMS
   container, so the rule-push and bucket-prune added here do not exist until a
   new image is deployed — publishing on an older image would deploy content and
   silently skip both. Run `deploy/release-cms.sh`, then pin the printed
   `tag@digest` in `pofallon/hola-apps` (`src/get2know-cms/src/compose.yaml`),
   regenerate the catalog, publish, and **update** the app in Hola.
   Never *uninstall* the Hola app to update it — that drops the DB and media
   volumes. Promote in place.

1. Set the publish env on the Hola app and redeploy it so the container picks it
   up. All five were **empty**, which silently disables auto-publish:

   | var | value |
   | --- | --- |
   | `AMPLIFY_APP_ID` | `<AMPLIFY_APP_ID>` |
   | `DEPLOY_S3_BUCKET` | `<DEPLOY_S3_BUCKET>` |
   | `AMPLIFY_BRANCH_NAME` | `main` |
   | `AWS_REGION` | `us-east-1` |
   | `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | the `get2know-static-deploy` key pair |

2. Trigger a publish with **content unchanged** (re-publish an already-published
   post). This exercises build → S3 mirror+prune → `update-app` → deploy without
   risking the draft. In the container log expect `[deploy] update-app: N rules`
   and a non-zero exit if the rules step failed — **do not ignore that**.
3. Verify on `main.<AMPLIFY_APP_ID>.amplifyapp.com`: every page 200s, the stale
   `/posts/<slug>` routes are **gone**, `/blog/<slug>/` 301s to the bare path,
   an unknown path returns a true **404** with a real body, media and
   `/sitemap.xml` `/rss.xml` `/robots.txt` all 200, and canonical tags + sitemap
   + robots now say **`www.get2know.io`**.
4. Publish **A WHERE and a Prayer**; confirm `/blog/a-where-and-a-prayer` renders
   and appears in the sitemap and feed.

### Phase B — move the domain

**B1 — pre-issue the certificate (still no production impact).** This takes ACM
validation off the critical path; it is the long pole otherwise. The old site
keeps serving on its own cert throughout.

```bash
aws acm request-certificate --region us-east-1 \
  --domain-name get2know.io --subject-alternative-names www.get2know.io \
  --validation-method DNS
# add the returned validation CNAME(s) to zone <HOSTED_ZONE_ID>, then wait:
aws acm describe-certificate --region us-east-1 --certificate-arn <arn> \
  --query 'Certificate.Status'      # proceed only at ISSUED
```

**B2 — the swap (production impact begins).** Do these back to back:

```bash
aws amplify delete-domain-association \
  --app-id <OLD_AMPLIFY_APP_ID> --domain-name get2know.io

aws amplify create-domain-association \
  --app-id <AMPLIFY_APP_ID> --domain-name get2know.io \
  --sub-domain-settings 'prefix=,branchName=main' 'prefix=www,branchName=main' \
  --certificate-settings "type=CUSTOM,customCertificateArn=<arn from B1>"
```

Amplify manages the Route53 records itself (the zone is in the same account).
Poll `aws amplify get-domain-association --app-id <AMPLIFY_APP_ID> --domain-name
get2know.io --query 'domainAssociation.domainStatus'` until `AVAILABLE`.

**Outage window** = from the delete until that reports `AVAILABLE` and DNS flips.
DNS is not the long pole: the apex is an A ALIAS (follows CloudFront's ~60s) and
the `www` CNAME has a 500s TTL. Amplify's own provisioning dominates.

### Phase C — verify live

5. On the real domain: the URL matrix from A3, plus **the apex→www 301**, which
   could not be tested before now — the rule keys off `https://get2know.io/<*>`
   and only fires once the domain is attached. Check a deep path
   (`https://get2know.io/blog/a-where-and-a-prayer`) preserves its path, not just
   the bare apex.
6. Confirm canonical tags, `sitemap.xml` and `rss.xml` all say `www`.

### Phase D — retire (only once stable)

7. Delete the old **`WEB_COMPUTE` app** `<OLD_AMPLIFY_APP_ID>`. Its `master` branch
   auto-build is already disabled, so it cannot rebuild in the meantime.
8. Remove the **old cert's** validation CNAME
   (`<OLD_CERT_VALIDATION_CNAME>`) from Route53.
9. Retire the legacy **`content/` tree + old MDX loaders** — Payload is the
   system of record.

### Rollback

Before B2: nothing to undo. After B2: delete the association on the static app
and recreate it on `<OLD_AMPLIFY_APP_ID>` — the same operation, the same outage
length. That symmetry is why Phase A is worth doing thoroughly.

## 7. Backups + restore drill

- Install the daily `pg_dump` cron — see [`deploy/backup/README.md`](./backup/README.md).
- Run a **restore drill** (`deploy/backup/restore.sh`) to prove backups restore
  and to satisfy **SC-007**. Re-run periodically.
