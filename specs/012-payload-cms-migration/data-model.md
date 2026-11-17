# Phase 1 Data Model: Payload CMS Migration

Collections modeled 1:1 from the current frontmatter/Zod schemas (`lib/mdx/validator.ts`, `lib/projects/schema.ts`, `lib/merch/schema.ts`). Draft/publish uses Payload's built-in **Versions + Drafts** (`versions: { drafts: true }`): the static build queries `_status = 'published'`; in-CMS preview reads the latest draft.

## Collection: Users (auth)

Admin identities. Authentication is OIDC (Authentik) via plugin; local password disabled in production.

| Field | Type | Rules |
|---|---|---|
| email | email | required, unique |
| roles | select[] | `admin` (default); single-author project |
| sub | text | OIDC subject, unique (set by plugin) |

## Collection: Media (uploads)

Images referenced by posts, projects, merch. Stored on homelab disk; emitted into the static build.

| Field | Type | Rules |
|---|---|---|
| filename / url | upload | required (image types) |
| alt | text | required (accessibility) |
| width, height | number | derived on upload |
| blurDataURL | text | generated at upload/build (preserves blur-up, FR-017) |

## Collection: Posts (blog)

Maps `content/blog/{slug}/index.mdx` frontmatter + body.

| Field | Type | Rules |
|---|---|---|
| title | text | required |
| slug | text | required, unique, lowercase; **preserved from existing URLs** (FR-006) |
| date | date | required (publish date, `YYYY-MM-DD`) |
| description | text | required, ≤ 200 chars |
| hero | group | optional — `image` (→ Media), `alt` (required if hero), `caption` (optional), `focalPoint` (optional) |
| body | richText (Lexical) | required; registered blocks: **Image** (→ Media, alt, caption), **PlaylistEmbed** (playlistId) — FR-015 |
| _status | draft/published | Payload versions; draft hidden from public (FR-003) |

Relationships: `hero.image → Media`; body `Image` blocks `→ Media`.

## Collection: Projects

Maps `content/projects/{slug}/index.md`.

| Field | Type | Rules |
|---|---|---|
| name | text | required |
| slug | text | required, unique, lowercase kebab; preserved |
| status | select | `ready` \| `in-progress` \| `coming-soon` (optional) |
| summary | text | required |
| tags | array<text> | ≥ 1 |
| links | array | ≥ 1; each: `label` (required), `url` (required, URL), `type` (`primary`\|`secondary`, default `secondary`) |
| hero | group | optional — `image` (→ Media), `alt` (required if hero) |
| order | number | optional (sort) |
| tier | select | `core` \| `side-quest` (default `core`) |
| _status | draft/published | Payload versions |

Relationships: `hero.image → Media`.

## Collection: Merch

Maps `content/merch/products.json` (array → rows). Display-only (no checkout).

| Field | Type | Rules |
|---|---|---|
| name | text | required, ≤ 100 |
| slug | text | required, unique, kebab `^[a-z0-9-]+$`, ≤ 50 |
| shortDescription | text | required, ≤ 200 |
| longDescription | textarea | required, ≤ 2000 |
| priceDisplay | text | required, ≤ 50 |
| heroImage | group | required — `image` (→ Media), `alt` (required) |
| galleryImages | array | ≤ 4; each: `image` (→ Media), `alt` (required) |
| status | select | `Available` \| `Coming Soon` \| `Sold Out` (required) |
| sortOrder | number | ≥ 0, default 0 |
| _status | draft/published | Payload versions |

Relationships: `heroImage.image`, `galleryImages[].image → Media`.

## State transitions (all content collections)

```
(new) ──save──▶ Draft ──publish──▶ Published ──edit+save──▶ Draft (of published) ──publish──▶ Published
                  │                     │
                  └── preview (in-CMS, real design, private) ── FR-016
                                        │
                                  publish ──▶ afterChange hook ──▶ build+deploy (+ Postiz)
```

- **Draft**: excluded from the static build and any feed/sitemap (FR-003); visible only via authenticated in-CMS preview (FR-016).
- **Published**: included in the next static build. `afterChange` on transition to published triggers the publish pipeline (see `contracts/publish-pipeline.md`).

## Cross-cutting rules

- **Slug preservation**: import verifies every slug matches the existing manifest; no URL changes (FR-005/006, SC-002).
- **Referential integrity**: deleting a Media asset in use is blocked or warned (avoid broken images).
- **System of record**: Postgres holds all of the above; daily off-host backup (FR-011, SC-007).
