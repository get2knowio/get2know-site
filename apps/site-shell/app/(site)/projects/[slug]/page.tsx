/**
 * Project Detail Page — rendered from the CMS (US2 / T027).
 * @see /specs/010-projects-section/contracts/routes.md
 *
 * Published content only, and fully prerenderable — draft rendering lives on
 * the server-only `/preview/projects/[slug]` route (FR-016), which is excluded
 * from the static export.
 */

import type { Metadata } from 'next';
import { getCmsProjectDetail } from '@/lib/cms/view-models';
import { getProjectSlugs } from '@/lib/cms/projects';
import { ProjectDetailView } from '@/components/projects/ProjectDetailView';
import ProjectNotFound from '@/components/projects/ProjectNotFound';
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
  const detail = await getCmsProjectDetail(slug);

  if (!detail) {
    return { title: 'Project Not Found' };
  }

  const override: Parameters<typeof buildPageMetadata>[0] = {
    title: detail.model.name,
    description: detail.model.summary,
  };

  if (detail.model.image) {
    override.shareImage = { url: detail.model.image.src, alt: detail.model.image.alt };
  }

  return buildPageMetadata(override, `/projects/${slug}`);
}

export default async function ProjectPage({ params }: PageParams) {
  const { slug } = await params;
  const detail = await getCmsProjectDetail(slug);

  if (!detail) {
    return (
      <main className="space-y-6">
        <ProjectNotFound attemptedSlug={slug} />
      </main>
    );
  }

  return <ProjectDetailView detail={detail} />;
}
