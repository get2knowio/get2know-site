import type { Metadata } from 'next';

import { BlogView } from '@/components/blog/BlogView';
import { getBlog } from '@/lib/cms/blog';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';
import { buildPageMetadata } from '@/lib/seo';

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
  return <BlogView posts={await getBlog()} />;
}
