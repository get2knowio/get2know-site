# Contract: Publish Pipeline (publish → live + social)

Defines what happens when an author publishes, and the guarantees the system makes. Satisfies FR-004, FR-010, FR-013, FR-014, SC-006, SC-008.

## Trigger

A content transition to `_status = published` fires a Payload `afterChange` hook (homelab, server-side). The hook enqueues two **independent** actions:

1. **Site publish** (required)
2. **Social promotion** (optional, decoupled)

## 1. Site publish

```
afterChange(published)
  → build: next build (output:'export' on the (site) group, via Local API)
  → deploy: aws s3 sync out/ s3://<bucket>   (Amplify ingests → CDN)
  → live within 10 minutes                    (SC-006)
```

**Guarantees**:
- **Atomic swap**: visitors never see a half-updated site; the previous version serves until the new deploy is fully live (SC-008, edge case "publish failure mid-run"). Achieved via Amplify's atomic deploy of the ingested build.
- **No author action**: no manual build, git, or console step (FR-004).
- **Build isolation**: the build runs in the homelab adjacent to Postgres; the CMS/datastore is never reached from AWS (FR-014).
- **Redirects preserved**: apex→www and case/trailing-slash normalization are enforced at the Amplify/CDN layer, not the app (FR-013).
- **Failure handling**: a failed build/deploy leaves the live site on the prior version and surfaces an error to the author; no partial deploy.

## 2. Social promotion (decoupled)

```
afterChange(published)
  → notify n8n (webhook)
      → compose per-platform captions (optionally AI)
      → Postiz public API: schedule posts to connected accounts
```

**Guarantees**:
- **Independence**: failure or unavailability of n8n/Postiz MUST NOT block or roll back the site publish (FR-010). The two actions do not share a transaction.
- **At-least-once intent**: a failed social step is logged for retry; it never re-triggers a site rebuild.
- **Opt-in**: social promotion can be disabled per-post or globally without affecting publishing.

## Non-goals

- Incremental/partial rebuilds (full static export is acceptable at this scale).
- Real-time publish (a ≤10-minute propagation window is the target, SC-006).
