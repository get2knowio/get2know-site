/**
 * The homepage with every saved draft in it (spec 017, FR-023), open on the tab
 * in `?tab=`. See `preview/blog/[slug]/page.tsx` for why preview is its own
 * server-only route and what stashes it out of the static export.
 */
import type { Metadata } from 'next';

import { HomeView } from '@/components/home/HomeView';
import { PreviewBridge } from '@/components/preview';
import { getHomepageDraft } from '@/lib/cms/homepage';
import { requireSignIn } from '@/lib/cms/preview-access';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Preview · Homepage',
  robots: { index: false, follow: false },
};

interface PreviewParams {
  searchParams: Promise<{ tab?: string | string[] }>;
}

export default async function HomePreviewPage({ searchParams }: PreviewParams) {
  const { tab } = await searchParams;
  const previewTab = typeof tab === 'string' ? tab : '';
  await requireSignIn(`/preview/home?tab=${encodeURIComponent(previewTab)}`);
  return (
    <>
      <PreviewBridge />
      <HomeView key={previewTab} {...await getHomepageDraft()} previewTab={previewTab} />
    </>
  );
}
