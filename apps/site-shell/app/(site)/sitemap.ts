import type { MetadataRoute } from 'next';

import { NO_ABOUT } from '@/lib/about/links';
import { getAboutLinks } from '@/lib/cms/about';
import { getPublishedPosts } from '@/lib/cms/posts';
import { getPublishedProjects } from '@/lib/cms/projects';
import { buildCanonicalUrl } from '@/lib/seo';

// Sitemap (T031). `output: export` requires a force-static sitemap, so it is always
// prerendered. The static export (STATIC_EXPORT=1, has a DB) bakes the real sitemap;
// the CMS server image builds with no DB, so there it bakes an empty one — the public
// sitemap is the Amplify one. Reads only published content (the CMS query layer filters
// `_status = published`), so drafts never appear (FR-018).
export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // No DB during the CMS server image build — emit an empty sitemap there.
  const publish = process.env.STATIC_EXPORT === '1';
  const posts = publish ? await getPublishedPosts() : [];
  const { hasPage } = publish ? await getAboutLinks() : NO_ABOUT;
  const projects = publish ? await getPublishedProjects() : [];

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: buildCanonicalUrl('/'), changeFrequency: 'weekly', priority: 1 },
    { url: buildCanonicalUrl('/blog'), changeFrequency: 'weekly', priority: 0.8 },
    { url: buildCanonicalUrl('/projects'), changeFrequency: 'weekly', priority: 0.8 },
    ...(hasPage ? [{ url: buildCanonicalUrl('/about'), changeFrequency: 'monthly' as const, priority: 0.6 }] : []),
  ];

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: buildCanonicalUrl(`/blog/${post.slug}`),
    lastModified: post.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: buildCanonicalUrl(`/projects/${project.slug}`),
    lastModified: project.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  return [...staticRoutes, ...postRoutes, ...projectRoutes];
}
