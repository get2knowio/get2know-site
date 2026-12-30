/**
 * Draft preview for a project (FR-016) — the target of the CMS Live Preview
 * iframe and Preview button. See `preview/blog/[slug]/page.tsx` for why preview
 * is its own server-only route and what stashes it out of the static export.
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProjectPage } from '@/lib/cms/project-pages';
import { getProjectBySlug } from '@/lib/cms/projects';
import { ProjectPageView } from '@/components/projects/ProjectPageView';
import { PreviewBridge } from '@/components/preview';
import { isSignedIn, requireSignIn } from '@/lib/cms/preview-access';

export const dynamic = 'force-dynamic';

interface PreviewParams {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PreviewParams): Promise<Metadata> {
  if (!(await isSignedIn())) return { title: 'Preview', robots: { index: false, follow: false } };
  const { slug } = await params;
  const project = await getProjectBySlug(slug, true);
  return {
    title: project ? `Preview · ${project.name}` : 'Preview · Project Not Found',
    robots: { index: false, follow: false },
  };
}

export default async function ProjectPreviewPage({ params }: PreviewParams) {
  const { slug } = await params;
  await requireSignIn(`/preview/projects/${encodeURIComponent(slug)}`);
  const project = await getProjectPage(slug, true);

  if (!project) {
    notFound();
  }

  return (
    <>
      <PreviewBridge />
      <ProjectPageView project={project} preview />
    </>
  );
}
