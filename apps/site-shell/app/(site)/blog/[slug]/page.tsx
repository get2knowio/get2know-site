/**
 * Blog Post Dynamic Route Page
 * Renders individual blog posts at /blog/[slug] from the CMS (spec 019).
 * @see /specs/019-blog-about/ · /specs/012-payload-cms-migration/
 *
 * Published content only, and fully prerenderable — draft rendering lives on
 * the server-only `/preview/blog/[slug]` route (FR-016), which is excluded from
 * the static export.
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { PostView } from '@/components/blog-post/PostView';
import { getPostPage } from '@/lib/cms/blog';
import { getPostBySlug, getPostSlugs } from '@/lib/cms/posts';
import { postShareImage } from '@/lib/cms/share-image';
import { buildPageMetadata } from '@/lib/seo';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

/** Pre-render all published post slugs — only for the static export (has a DB).
 *  The server image builds with no DB and renders these on-demand at runtime. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  if (process.env.STATIC_EXPORT !== '1') return [];
  const slugs = await getPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return { title: 'Post Not Found' };
  }
  const share = postShareImage(post);
  return buildPageMetadata(
    { title: post.title, description: post.description, ...(share ? { shareImage: { url: share.url, alt: share.alt } } : {}) },
    `/blog/${slug}`
  );
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getPostPage(slug);

  if (!post) {
    notFound();
  }

  return <PostView post={post} />;
}
