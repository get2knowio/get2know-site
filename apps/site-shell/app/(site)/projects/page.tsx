/** The Projects page (spec 018). */
import type { Metadata } from 'next';

import { ProjectsView } from '@/components/projects/ProjectsView';
import { getProjectsPage } from '@/lib/cms/project-pages';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';
import { buildPageMetadata } from '@/lib/seo';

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
  return <ProjectsView {...await getProjectsPage()} />;
}
