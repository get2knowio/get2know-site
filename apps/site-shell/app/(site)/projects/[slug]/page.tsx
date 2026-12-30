/**
 * One project's page, from the CMS (spec 018).
 *
 * Published content only, and fully prerenderable: draft rendering lives on
 * the server-only `/preview/projects/[slug]` route (spec 012, FR-016), which is
 * excluded from the static export.
 */

import type { Metadata } from 'next';

import ProjectNotFound from '@/components/projects/ProjectNotFound';
import { ProjectPageView } from '@/components/projects/ProjectPageView';
import { getProjectPage } from '@/lib/cms/project-pages';
import { getProjectBySlug, getProjectSlugs } from '@/lib/cms/projects';
import { publicShareImage } from '@/lib/cms/public-artwork';
import { buildPageMetadata } from '@/lib/seo';

interface PageParams {
  params: Promise<{ slug: string }>;
}

// Only the static export (has a DB) enumerates slugs; the server image builds
// with no DB and renders these on-demand at runtime.
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  if (process.env.STATIC_EXPORT !== '1') return [];
  const slugs = await getProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: 'Project Not Found' };

  const share = project.picture?.kind === 'screenshot' ? publicShareImage(project.picture.screenshot) : null;
  return buildPageMetadata(
    {
      title: project.name,
      description: project.summary,
      ...(share ? { shareImage: { url: share.url, alt: share.alt } } : {}),
    },
    `/projects/${slug}`
  );
}

export default async function ProjectRoute({ params }: PageParams) {
  const { slug } = await params;
  const project = await getProjectPage(slug);
  return project ? <ProjectPageView project={project} /> : <ProjectNotFound attemptedSlug={slug} />;
}
