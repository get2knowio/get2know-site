/**
 * Projects Index Page
 * @see /specs/010-projects-section/contracts/routes.md
 */

import { getCmsProjectCards } from '@/lib/cms/view-models';
import ProjectCard from '@/components/projects/ProjectCard';
import ProjectEmptyState from '@/components/projects/ProjectEmptyState';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';

export const metadata: Metadata = buildPageMetadata(
  {
    title: 'Open Source Projects',
    description: 'Browse open source projects and contributions.',
  },
  '/projects'
);

export default async function ProjectsPage() {
  // Server image (no DB at build) renders on-demand; the static export prerenders.
  await deferToRuntimeUnlessStaticExport();
  const projectCards = await getCmsProjectCards();

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold text-shell-foreground">Open Source Projects</h1>
      <section aria-label="Projects" className="space-y-4">
        {projectCards.length === 0 ? (
          <ProjectEmptyState />
        ) : (
          projectCards.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))
        )}
      </section>
    </main>
  );
}
