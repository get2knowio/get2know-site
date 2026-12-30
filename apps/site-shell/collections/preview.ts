import type { CollectionConfig } from 'payload';

/**
 * Draft-preview wiring for the admin (FR-016).
 *
 * Both entry points resolve to the server-only `/preview/...` route that renders
 * the latest draft version in the real site design:
 *   - `admin.livePreview.url` — the in-admin iframe, side by side with the editor.
 *   - `admin.preview` — the "Preview" button, opening the draft in a new tab.
 *
 * `PAYLOAD_PUBLIC_SERVER_URL` must be the origin the *browser* uses to reach the
 * editing server (the homelab proxy hostname, not `localhost`), or the iframe
 * loads nothing and `RefreshOnSave` drops the admin's postMessages as
 * cross-origin.
 */

type CollectionAdmin = NonNullable<CollectionConfig['admin']>;
type LivePreviewUrl = NonNullable<CollectionAdmin['livePreview']>['url'];
type PreviewFn = NonNullable<CollectionAdmin['preview']>;

const previewBase = process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000';

/** A document's slug, tolerating the partial/unsaved docs the admin passes. */
function slugOf(doc: unknown): string {
  if (typeof doc === 'object' && doc !== null && 'slug' in doc) {
    const { slug } = doc as { slug?: unknown };
    if (typeof slug === 'string') return slug;
  }
  return '';
}

/** `blog` + `{ slug: 'x' }` → `https://cms.example/preview/blog/x` */
export function previewUrl(section: string, doc: unknown): string {
  return `${previewBase}/preview/${section}/${slugOf(doc)}`;
}

export const livePreviewUrl =
  (section: string): LivePreviewUrl =>
  ({ data }) =>
    previewUrl(section, data);

export const previewButtonUrl =
  (section: string): PreviewFn =>
  (doc) =>
    previewUrl(section, doc);

/** The About page as last saved (spec 019). */
export const aboutPreviewUrl = `${previewBase}/preview/about`;

/** The homepage with drafts in it, open on one tab: a project's slug or What's next (spec 017). */
export const homepagePreviewUrl = (tab: string): string =>
  `${previewBase}/preview/home?tab=${encodeURIComponent(tab)}`;
