import type { NavigationLink, NavigationPath } from './types';

/** The organization, which lists every public repository there. */
export const GITHUB_URL = 'https://github.com/get2knowio';

const REQUIRED_PATHS: NavigationPath[] = ['/projects', '/blog', GITHUB_URL];

/**
 * The menu, in order. The logo leads home, so there is no Home item. About
 * goes between Blog and GitHub when its page exists (spec 019).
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
    label: 'GitHub',
    path: GITHUB_URL,
    description: 'The source of every public project.',
    order: 2,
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

export function getNavigationLinks(): NavigationLink[] {
  return orderedLinks.map((link) => ({ ...link }));
}

export function findNavigationLink(path: NavigationPath): NavigationLink | undefined {
  return orderedLinks.find((link) => link.path === path);
}

export type NavigationLinksResponse = {
  links: NavigationLink[];
};
