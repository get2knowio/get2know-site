import { NO_ABOUT, type AboutLinks } from './about/links';
import { getNavigationLinks, GITHUB_URL } from './navigation';
import type { FooterContent, SiteMetadata, SiteShellLayout } from './types';

const BRAND_NAME = 'get2know.io';

const siteMetadata: SiteMetadata = {
  title: BRAND_NAME,
  description:
    'Learning out loud. A workshop where ideas come to life.',
  ogImage: '/assets/get2know-share.png',
};

/** About and "About the founder" are there while they lead somewhere (spec 019, FR-020). */
const footerContent = ({ hasPage, hasFounder }: AboutLinks): FooterContent => ({
  text: 'Building for a world where humans and AI work together.',
  groups: [
    {
      title: 'Studio',
      links: [
        { label: 'Projects', href: '/projects' },
        { label: 'Blog', href: '/blog' },
        ...(hasPage ? [{ label: 'About', href: '/about' }] : []),
      ],
    },
    {
      title: 'Connect',
      links: [
        ...(hasFounder ? [{ label: 'About the founder', href: '/about#founder' }] : []),
        { label: 'GitHub', href: GITHUB_URL },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/paulofallon/' },
      ],
    },
  ],
});

export function getSiteShellLayout(about: AboutLinks = NO_ABOUT): SiteShellLayout {
  return {
    id: 'site-shell',
    brandName: BRAND_NAME,
    navigationLinks: getNavigationLinks(about),
    metadata: siteMetadata,
    footer: footerContent(about),
  };
}

export function getSiteMetadata(): SiteMetadata {
  return siteMetadata;
}
