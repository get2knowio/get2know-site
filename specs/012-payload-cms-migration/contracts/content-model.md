# Contract: Content Read Model (build ↔ CMS)

This is the internal contract between the **static build** and the **CMS**. The build reads content through Payload's Local API; these guarantees must hold so the frontend renders identically to today.

## Read interface (Local API, in-process at build)

```
getPublishedPosts()      → Post[]      // _status = published, ordered by date desc
getPostBySlug(slug)      → Post | null
getPublishedProjects()   → Project[]   // ordered by order asc, then name
getProjectBySlug(slug)   → Project | null
getPublishedMerch()      → Merch[]     // ordered by sortOrder asc
getMerchBySlug(slug)     → Merch | null
```

For **preview** (FR-016), the same functions accept a `draft: true` flag and run server-side in the homelab (never in the exported static output).

## Guarantees

- **Published-only**: the build MUST receive only `_status = published` content; drafts never appear in `out/`, feeds, or sitemap (FR-003).
- **Slug stability**: every returned `slug` matches the pre-migration URL exactly (FR-006, SC-002). The build fails if any slug diverges from the manifest.
- **Media resolution**: image references resolve to concrete files with `width`, `height`, and `blurDataURL`, so responsive images + blur-up are preserved (FR-017).
- **Body shape**: `body` is Lexical rich-text; the renderer maps text nodes to the existing typography and the `Image` / `PlaylistEmbed` blocks to the existing MDX components — producing identical markup.
- **Field parity**: the shape returned per collection matches `data-model.md` field-for-field (superset of today's frontmatter).

## Consumers

`lib/cms/{posts,projects,merch,media}.ts` (new query layer) replace the retired `lib/mdx/*`, `lib/projects/loader.ts`, `lib/merch/loader.ts`. Page components are unchanged; only their data source changes.
