import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteDocument } from '@/components/site/SiteDocument';
import { getAboutLinks } from '@/lib/cms/about';
import { getGlobalSEOConfig, buildCanonicalUrl, resolveShareImageUrl } from '@/lib/seo';

const globalConfig = getGlobalSEOConfig();

export const metadata: Metadata = {
  title: globalConfig.defaultTitle,
  description: globalConfig.defaultDescription,
  metadataBase: new URL(globalConfig.canonicalHost),
  alternates: {
    canonical: buildCanonicalUrl('/'),
  },
  openGraph: {
    title: globalConfig.defaultTitle,
    description: globalConfig.defaultDescription,
    type: 'website',
    url: buildCanonicalUrl('/'),
    siteName: globalConfig.siteName,
    locale: globalConfig.locale,
    images: [
      {
        url: resolveShareImageUrl(globalConfig.defaultShareImage) || globalConfig.defaultShareImage,
        width: 1200,
        height: 630,
        alt: globalConfig.defaultTitle,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: globalConfig.defaultTitle,
    description: globalConfig.defaultDescription,
    images: [resolveShareImageUrl(globalConfig.defaultShareImage) || globalConfig.defaultShareImage],
    ...(globalConfig.twitterHandle && { site: `@${globalConfig.twitterHandle}` }),
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  return <SiteDocument about={await getAboutLinks()}>{children}</SiteDocument>;
}
