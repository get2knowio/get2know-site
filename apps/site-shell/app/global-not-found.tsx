import type { Metadata } from 'next';

import { SiteDocument } from '@/components/site/SiteDocument';

import { getAboutLinks } from '@/lib/cms/about';

import NotFound from './(site)/not-found';

/**
 * An address that matches no page. The export writes this as `404.html`.
 *
 * The site and the CMS each have their own root layout, so Next.js can't tell
 * which one an unknown address belongs to and would show its own plain page.
 */
export const metadata: Metadata = {
  title: 'Page Not Found | get2know.io',
  robots: { index: false, follow: false },
};

export default async function GlobalNotFound() {
  return (
    <SiteDocument about={await getAboutLinks()}>
      <NotFound />
    </SiteDocument>
  );
}
