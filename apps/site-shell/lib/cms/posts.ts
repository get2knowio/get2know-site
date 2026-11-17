import type { Post } from '@/payload-types';

import { getCms } from './payload';

/**
 * Published posts, newest first (contracts/content-model.md). Drafts are
 * excluded by the collection's access control (FR-003), so the static build,
 * feeds, and sitemap never see them.
 */
export async function getPublishedPosts(): Promise<Post[]> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    sort: '-date',
    depth: 2,
    limit: 0,
    pagination: false,
  });
  return docs;
}

/**
 * A single post by slug. `draft: true` returns the latest draft for in-CMS
 * preview (FR-016); it runs server-side in the homelab, never in `out/`.
 *
 * Without `draft`, the `_status` filter is explicit rather than left to the
 * collection's access control: the Local API runs with `overrideAccess: true`,
 * so `publishedOrAuth` never evaluates here and an unpublished post would
 * otherwise render at its public URL on the editing server (FR-003).
 */
export async function getPostBySlug(slug: string, draft = false): Promise<Post | null> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'posts',
    where: draft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    draft,
    depth: 2,
    limit: 1,
    pagination: false,
  });
  return docs[0] ?? null;
}

/** All published slugs — for `generateStaticParams`. */
export async function getPostSlugs(): Promise<string[]> {
  const posts = await getPublishedPosts();
  return posts.map((p) => p.slug);
}
