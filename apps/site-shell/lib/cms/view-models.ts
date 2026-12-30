/**
 * CMS view-model adapters (T027). Map Payload documents to the exact view
 * models the existing `(site)` pages/components already consume (from the MDX
 * era), so pages change only their data source — not their markup. This keeps
 * the static render identical (US2 parity gate) while sourcing from the CMS.
 */
import type { Post } from '@/payload-types';
import type { BlogIndexEntry, ProcessedImage } from '@/lib/mdx/types';
import { formatDate } from '@/lib/format-date';

import { resolveMedia } from './media';
import { getPostBySlug, getPublishedPosts } from './posts';

/** Convert a Payload media relationship to the frontend `ProcessedImage` shape. */
export function toProcessedImage(ref: unknown): ProcessedImage | null {
  const media = resolveMedia(ref as Parameters<typeof resolveMedia>[0]);
  if (!media || !media.url) return null;
  return {
    src: media.url,
    width: media.width,
    height: media.height,
    alt: media.alt,
    ...(media.blurDataURL ? { blurDataURL: media.blurDataURL } : {}),
    ...(media.srcSet ? { srcSet: media.srcSet } : {}),
  };
}

/** Blog index entries from the CMS (published only, newest-first). */
export async function getCmsPostsForIndex(): Promise<BlogIndexEntry[]> {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({
    slug: post.slug,
    title: post.title || 'Untitled Post',
    formattedDate: formatDate(post.date),
    rawDate: post.date.slice(0, 10),
    summary: post.description ?? '',
    url: `/blog/${post.slug}`,
    heroImage: toProcessedImage(post.hero?.image),
  }));
}

/** Full blog post view model + Lexical body for the post route. */
export interface CmsPostPage {
  slug: string;
  title: string;
  formattedDate: string;
  rawDate: string;
  description: string;
  heroImage: ProcessedImage | null;
  body: Post['body'];
}

/**
 * `draft: true` returns the latest draft version rather than the published
 * record, for in-CMS Live Preview (FR-016).
 *
 * The distinction is not cosmetic: a `draft: true` save appends a version row
 * and leaves the main record untouched, so a post edited but never published
 * renders its last *published* state — or 404s if it never had one. Preview is
 * the only way to see current content without publishing it.
 *
 * Safe for the static export by construction: it runs server-side only, and
 * `generateStaticParams` enumerates published slugs alone.
 */
export async function getCmsPostPage(
  slug: string,
  draft = false,
): Promise<CmsPostPage | null> {
  const post = await getPostBySlug(slug, draft);
  if (!post) return null;
  return {
    slug: post.slug,
    title: post.title || 'Untitled Post',
    formattedDate: formatDate(post.date),
    rawDate: post.date.slice(0, 10),
    description: post.description ?? '',
    heroImage: toProcessedImage(post.hero?.image),
    body: post.body,
  };
}
