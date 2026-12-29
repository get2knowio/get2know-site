/**
 * Projects Index Page
 * @see /specs/010-projects-section/contracts/routes.md
 */

import { getCmsProjectCards } from '@/lib/cms/view-models';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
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
    <div className="g2k-container site-page">
      <SectionHeading as="h1" title="Open Source Projects" />
      <section aria-label="Projects" className="mt-[var(--space-7)]">
        {projectCards.length === 0 ? (
          <p className="g2k-empty">No projects yet. Check back soon!</p>
        ) : (
          <div className="site-grid">
            {projectCards.map((project) => (
              <Card
                key={project.slug}
                as="h2"
                href={project.href}
                title={project.name}
                text={project.summary}
                tags={project.tags}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
