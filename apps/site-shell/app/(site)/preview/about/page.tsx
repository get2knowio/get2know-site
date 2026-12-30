/**
 * The About page as last saved (spec 019, FR-024). See
 * `preview/blog/[slug]/page.tsx` for why preview is its own server-only route
 * and what stashes it out of the static export.
 */
import type { Metadata } from 'next';

import { AboutView } from '@/components/about/AboutView';
import { PreviewBridge } from '@/components/preview';
import { getAboutDraft } from '@/lib/cms/about';
import { requireSignIn } from '@/lib/cms/preview-access';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Preview · About',
  robots: { index: false, follow: false },
};

export default async function AboutPreviewPage() {
  await requireSignIn('/preview/about');
  return (
    <>
      <PreviewBridge />
      <AboutView about={await getAboutDraft()} />
    </>
  );
}
