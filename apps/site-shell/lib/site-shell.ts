import { getNavigationLinks, GITHUB_URL } from './navigation';
import type { FooterContent, NavigationLink, SiteMetadata, SiteShellLayout } from './types';

const BRAND_NAME = 'get2know.io';

const siteMetadata: SiteMetadata = {
  title: BRAND_NAME,
  description:
    'Learning out loud. A workshop where ideas come to life.',
  ogImage: '/assets/get2know-share.png',
};

const footerContent: FooterContent = {
  text: 'Building for a world where humans and AI work together.',
  // "About" and "About the founder" join these when the page exists (spec 019).
  groups: [
    {
      title: 'Studio',
      links: [
        { label: 'Projects', href: '/projects' },
        { label: 'Blog', href: '/blog' },
      ],
    },
    {
      title: 'Connect',
      links: [
        { label: 'GitHub', href: GITHUB_URL },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/paulofallon/' },
      ],
    },
  ],
};

const navigationLinks: NavigationLink[] = getNavigationLinks();

const siteShellLayout: SiteShellLayout = {
  id: 'site-shell',
  brandName: BRAND_NAME,
  navigationLinks,
  metadata: siteMetadata,
  footer: footerContent,
};

export function getSiteShellLayout(): SiteShellLayout {
  return siteShellLayout;
}

export function getSiteMetadata(): SiteMetadata {
  return siteMetadata;
}

export function getFooterContent(): FooterContent {
  return footerContent;
}
