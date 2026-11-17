import { getCmsPostsForIndex } from '@/lib/cms/view-models';
import { BlogPostCard, EmptyState } from '@/components/blog';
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
    <main className="space-y-6">
      <h1 className="text-2xl font-bold text-shell-foreground">Blog</h1>
      <section aria-label="Blog posts" className="space-y-4">
        {posts.length === 0 ? (
          <EmptyState />
        ) : (
          posts.map((post) => (
            <BlogPostCard key={post.slug} post={post} />
          ))
        )}
      </section>
    </main>
  );
}
