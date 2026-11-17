/**
 * Blog Post Dynamic Route Page
 * Renders individual blog posts at /blog/[slug] from the CMS (US2 / T027).
 * @see /specs/006-blog-post-route/ · /specs/012-payload-cms-migration/
 *
 * Published content only, and fully prerenderable — draft rendering lives on
 * the server-only `/preview/blog/[slug]` route (FR-016), which is excluded from
 * the static export.
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCmsPostPage } from '@/lib/cms/view-models';
import { getPostSlugs } from '@/lib/cms/posts';
import { BlogPostArticle } from '@/components/blog-post/BlogPostArticle';
import { buildPageMetadata } from '@/lib/seo';
import type { BlogPostPageProps } from '@/lib/mdx/blog-post-types';

/** Pre-render all published post slugs — only for the static export (has a DB).
 *  The server image builds with no DB and renders these on-demand at runtime. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  if (process.env.STATIC_EXPORT !== '1') return [];
  const slugs = await getPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getCmsPostPage(slug);
  if (!post) {
    return { title: 'Post Not Found' };
  }
  return buildPageMetadata({ title: post.title, description: post.description }, `/blog/${slug}`);
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getCmsPostPage(slug);

  if (!post) {
    notFound();
  }

  return <BlogPostArticle post={post} />;
}
