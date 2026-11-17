# Hosting the CMS on Hola (first-party, private catalog)

This packages the get2know.io **CMS backend** (Payload admin `/admin` + REST/GraphQL
API `/api` + Postgres) as a [Hola](https://github.com/try-hola/hola) app so the
homelab platform runs it — with Traefik ingress, SSO, health, backups and
lifecycle — instead of the hand-rolled `deploy/docker-compose.yml` + reverse
proxy + Authentik. The **public site is unchanged**: it is still built with
`npm run -w apps/site-shell build:static` and deployed to AWS Amplify.

It is a **first-party** app: published to *our own* GHCR namespace and served from
a **private catalog** ([`pofallon/hola-apps`](https://github.com/pofallon/hola-apps)),
**never** added to `try-hola/apps/catalog.json`. It does not appear in the public
catalog.

## Two repos, two artifacts (don't conflate them)

| Artifact | Lives in | What it is |
|----------|----------|------------|
| **Runtime image** `ghcr.io/get2knowio/hola-get2know-cms-web` | **this repo** (`deploy/Dockerfile`, `get2knowio` org) | the actual container Hola runs (server build: admin + API + site) |
| **App package** `ghcr.io/pofallon/hola-get2know-cms` + `catalog.json` | [`pofallon/hola-apps`](https://github.com/pofallon/hola-apps) | the `compose.yaml` + `manifest.json` Hola pulls, and the catalog index |

Hola runs **prebuilt images** — it does not build from source. So this repo's only
job is to build + push the image; `hola-apps` owns the package that references it by
digest and the catalog that lists it.

The image build runs in **CI** (`.github/workflows/publish-cms-image.yml`): push a
`cms-v<version>` tag (or run it manually) and it builds + pushes the image and
prints the digest to pin. `build-image.sh` is a local fallback that does the same
by hand.

```
.github/workflows/publish-cms-image.yml  # CANONICAL: build + push image on cms-v* tag
deploy/hola/
├── build-image.sh   # local fallback — build deploy/Dockerfile -> push -> print digest
└── README.md        # this file
```

## Local preview — still fully intact

Moving the CMS to Hola does **not** change local preview. `build:static` takes
`DATABASE_URI` as input, so you preview against whatever DB you point it at and
only *publish* against the Hola/prod CMS.

**Author + preview against the dev Postgres (the devcontainer already runs one):**

```bash
export NVM_DIR=/usr/local/share/nvm; . "$NVM_DIR/nvm.sh"; nvm use 22.11.0
cd apps/site-shell
export DATABASE_URI="postgres://payload:payload@db:5432/payload" \
       PAYLOAD_SECRET="dev-secret-change-me" \
       PAYLOAD_PUBLIC_SERVER_URL="http://localhost:3000" NODE_ENV=production
npm run preview:static        # build:static -> out/, then serves it on :5000
```

Open <http://localhost:5000> — the exact bytes that will go to Amplify.

**Preview the real content that's on Hola** (before Amplify publish): point
`DATABASE_URI` at the Hola-hosted Postgres (e.g. an SSH tunnel to the homelab, or
Hola exposing the `db` service), then run the same `preview:static`.

**Offline preview from a Hola snapshot:** `pg_dump` the Hola DB, restore into the
local dev Postgres, then `preview:static`. (This is also the backup path — see
below.)

So the flow is: **author locally → `preview:static` → publish to Hola → Amplify
rebuild**. Preview always happens before anything reaches Amplify.

## Publish flow (image here → package in hola-apps)

**1. Build + push the runtime image (CI, from this repo):**

```bash
git tag cms-v0.1.0 && git push origin cms-v0.1.0   # -> runs publish-cms-image.yml
```

The workflow builds + pushes `ghcr.io/get2knowio/hola-get2know-cms-web:<version>`
(the `get2knowio` org that owns this repo) and prints the pushed **digest** to the
run's job summary. (Local fallback: `OWNER=get2knowio deploy/hola/build-image.sh`.)

**2. Pin the digest + publish the package (in `hola-apps`):**

```bash
# edit src/get2know-cms/src/compose.yaml -> image: ghcr.io/get2knowio/hola-get2know-cms-web@sha256:<digest>
node scripts/generate-catalog.mjs
OWNER=pofallon ./scripts/publish-packages.sh   # oras-push the package to GHCR
git commit -am "get2know-cms: pin image digest" && git push
```

> The package publish above is still manual (`publish-packages.sh`). The intended
> companion is a `build-and-publish.yml` in `hola-apps` — ported from
> `try-hola/apps` — that oras-pushes the package on merge, matching how the public
> catalog does it. `hola-apps` today only has `catalog.yml` (regen/verify).

> **Migrate-on-boot:** the compose `command` runs `payload migrate` at startup,
> which needs Node **≥ 22.11**. `deploy/Dockerfile` is pinned to
> `node:22.11.0-alpine` for this reason (this also applies to the homelab
> compose, which shares the same Dockerfile).

## Deploy on Hola (private catalog)

Hola's **multi-catalog** capability is in place, so add `hola-apps` as a custom
source:

```
url:   https://raw.githubusercontent.com/pofallon/hola-apps/main/catalog.json
auth:  ghcr.io  +  GHCR PAT (read:packages)   # repo + packages are private
trust: custom
```

`get2know-cms` then appears in Hola's app browser alongside the public catalog
(namespaced by source). At install, Hola's wizard collects the `defaultEnv` secrets
(`PAYLOAD_SECRET`, `POSTGRES_PASSWORD`) and routes
`https://get2know-cms.<HOLA_BASE_DOMAIN>` to the `web` service.

_Install-by-ref_ (`ghcr.io/pofallon/hola-get2know-cms:<version>`) also works for a
one-off without registering the source.

## To confirm / add (schemas I couldn't verify from outside)

The `auth` and `backup` manifest blocks live in `hola-apps/src/get2know-cms/src/manifest.json`.
They were left out until the exact field names your Hola build validates are
confirmed, so the manifest passes strict validation on first install:

- **SSO / `auth`** — Payload has its own admin login, so the lowest-friction
  option is Hola **forward-auth** in front of `/admin` + `/api`. A full
  `native-oidc` block (like Gitea's) needs a Payload OIDC plugin.
- **`backup`** — add a pre-snapshot `pg_dump` hook for transaction-consistent
  Postgres backups (media is plain files on the volume). Rough shape:

  ```json
  "backup": {
    "pre": [
      { "service": "db", "command": ["sh", "-c", "pg_dump -U payload payload > ${HOLA_APP_DATA}/backup/payload.sql"] }
    ]
  }
  ```

## Spec-012 payoff

Hosting the CMS on Hola retires the manual infra tasks: Traefik replaces the
reverse proxy (T042), Hola's auth replaces the Authentik wiring, and the backup
hook + snapshot restore covers the restore drill (T048).
