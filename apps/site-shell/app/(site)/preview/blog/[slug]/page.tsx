/**
 * Draft preview for a blog post (FR-016) — the target of the CMS Live Preview
 * iframe and Preview button (`collections/preview.ts`).
 *
 * Server-only by construction: `scripts/build-static.ts` stashes this whole
 * `preview/` subtree before the static export runs, so drafts can never reach
 * `out/` and `force-dynamic` never collides with `output: 'export'`. It exists
 * as its own route rather than a `?preview=1` flag on `/blog/[slug]` because
 * reading search params is dynamic API usage, which would either break the
 * export or 500 the published route on the editing server.
 *
 * `force-dynamic` is what makes it a *preview*: every request re-reads the
 * latest draft instead of serving a cached render of an older one.
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPostPage } from '@/lib/cms/blog';
import { getPostBySlug } from '@/lib/cms/posts';
import { PostView } from '@/components/blog-post/PostView';
import { PreviewBridge } from '@/components/preview';
import { isSignedIn, requireSignIn } from '@/lib/cms/preview-access';

export const dynamic = 'force-dynamic';

interface PreviewParams {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PreviewParams): Promise<Metadata> {
  if (!(await isSignedIn())) return { title: 'Preview', robots: { index: false, follow: false } };
  const { slug } = await params;
  const post = await getPostBySlug(slug, true);
  return {
    title: post ? `Preview · ${post.title}` : 'Preview · Post Not Found',
    robots: { index: false, follow: false },
  };
}

export default async function BlogPostPreviewPage({ params }: PreviewParams) {
  const { slug } = await params;
  await requireSignIn(`/preview/blog/${encodeURIComponent(slug)}`);
  const post = await getPostPage(slug, true);

  if (!post) {
    notFound();
  }

  return (
    <>
      <PreviewBridge />
      <PostView post={post} preview />
    </>
  );
}
