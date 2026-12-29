import { getCmsPostsForIndex } from '@/lib/cms/view-models';
import BlogPostCard from '@/components/blog/BlogPostCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';

export const metadata: Metadata = buildPageMetadata(
  {
    title: 'Blog',
    description: 'Latest blog posts and articles from get2know.io.',
  },
  '/blog'
);

export default async function BlogPage() {
  // Server image (no DB at build) renders on-demand; the static export prerenders.
  await deferToRuntimeUnlessStaticExport();
  const posts = await getCmsPostsForIndex();

  return (
    <div className="g2k-container site-page">
      <SectionHeading as="h1" title="Blog" />
      <section aria-label="Blog posts" className="mt-[var(--space-7)]">
        {posts.length === 0 ? (
          <p className="g2k-empty">No posts yet. Check back soon!</p>
        ) : (
          posts.map((post) => <BlogPostCard key={post.slug} post={post} />)
        )}
      </section>
    </div>
  );
}
