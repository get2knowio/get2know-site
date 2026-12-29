/**
 * Draft preview for a project (FR-016) — the target of the CMS Live Preview
 * iframe and Preview button. See `preview/blog/[slug]/page.tsx` for why preview
 * is its own server-only route and what stashes it out of the static export.
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCmsProjectDetail } from '@/lib/cms/view-models';
import { ProjectDetailView } from '@/components/projects/ProjectDetailView';
import { PreviewBridge } from '@/components/preview';
import { isSignedIn, requireSignIn } from '@/lib/cms/preview-access';

export const dynamic = 'force-dynamic';

interface PreviewParams {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PreviewParams): Promise<Metadata> {
  if (!(await isSignedIn())) return { title: 'Preview', robots: { index: false, follow: false } };
  const { slug } = await params;
  const detail = await getCmsProjectDetail(slug, true);
  return {
    title: detail ? `Preview · ${detail.model.name}` : 'Preview · Project Not Found',
    robots: { index: false, follow: false },
  };
}

export default async function ProjectPreviewPage({ params }: PreviewParams) {
  const { slug } = await params;
  await requireSignIn(`/preview/projects/${encodeURIComponent(slug)}`);
  const detail = await getCmsProjectDetail(slug, true);

  if (!detail) {
    notFound();
  }

  return (
    <>
      <PreviewBridge />
      <ProjectDetailView detail={detail} preview />
    </>
  );
}
