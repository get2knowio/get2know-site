import { NO_ABOUT, type AboutLinks } from './about/links';
import type { NavigationLink, NavigationPath } from './types';

/** The organization, which lists every public repository there. */
export const GITHUB_URL = 'https://github.com/get2knowio';

const ABOUT_PATH = '/about';

const REQUIRED_PATHS: NavigationPath[] = ['/projects', '/blog', GITHUB_URL];

/**
 * The menu, in order. The logo leads home, so there is no Home item. About is
 * left out while its page isn't published (spec 019, FR-020).
 */
const NAVIGATION_LINKS: NavigationLink[] = [
  {
    label: 'Projects',
    path: '/projects',
    description: 'Things being built, things being tinkered with, things that work.',
    order: 0,
    isPrimary: true,
  },
  {
    label: 'Blog',
    path: '/blog',
    description: 'Field notes, half-formed ideas, and the occasional epiphany.',
    order: 1,
    isPrimary: true,
  },
  {
    label: 'About',
    path: ABOUT_PATH,
    description: 'What the studio is for, and who is behind it.',
    order: 2,
    isPrimary: true,
  },
  {
    label: 'GitHub',
    path: GITHUB_URL,
    description: 'The source of every public project.',
    order: 3,
    isPrimary: true,
  },
];

const orderedLinks = NAVIGATION_LINKS.slice().sort((a, b) => a.order - b.order);
const missingPaths = REQUIRED_PATHS.filter(
  (path) => !orderedLinks.some((link) => link.path === path),
);

if (missingPaths.length > 0) {
  throw new Error(
    `Navigation registry missing required paths: ${missingPaths
      .map((path) => `"${path}"`)
      .join(', ')}`,
  );
}

export function getNavigationLinks({ hasPage }: Pick<AboutLinks, 'hasPage'> = NO_ABOUT): NavigationLink[] {
  return orderedLinks.filter(({ path }) => hasPage || path !== ABOUT_PATH).map((link) => ({ ...link }));
}

export function findNavigationLink(path: NavigationPath): NavigationLink | undefined {
  return orderedLinks.find((link) => link.path === path);
}

export type NavigationLinksResponse = {
  links: NavigationLink[];
};
