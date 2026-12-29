import type { ProjectStatus } from './types';

/**
 * The project cards written into today's homepage. Only the page imports this,
 * on the server, so a card that isn't shown isn't in the site's files either
 * (spec 014, FR-005). The redesign replaces it with the CMS entries.
 */
export interface FeaturedProject {
  id: string;
  name: string;
  slug: string;
  description: string;
  tags: string[];
  status: ProjectStatus;
}

const FEATURED: FeaturedProject[] = [
  {
    id: 'remo',
    name: 'Remo',
    slug: 'remo',
    description: 'Automated cloud dev server provisioning with DevContainers and persistent sessions.',
    tags: ['Ansible', 'Hetzner', 'DevContainers'],
    status: 'ready',
  },
  {
    id: 'maverick',
    name: 'Maverick',
    slug: 'maverick',
    description: 'AI-powered development workflow orchestration using autonomous Claude agents.',
    tags: ['Python', 'Claude AI', 'CLI'],
    status: 'in-progress',
  },
  {
    id: 'deacon',
    name: 'Deacon',
    slug: 'deacon',
    description: 'Fast, lightweight Rust implementation of the DevContainer CLI.',
    tags: ['Rust', 'DevContainers', 'CLI'],
    status: 'in-progress',
  },
  {
    id: 'newcleus',
    name: 'Newcleus',
    slug: 'newcleus',
    description: "It's a wiki wiki wiki wiki...",
    tags: ['Node.js', 'TypeScript'],
    status: 'coming-soon',
  },
];

/** The cards whose project is published. */
export const featuredProjects = (publishedSlugs: readonly string[]): FeaturedProject[] =>
  FEATURED.filter((project) => publishedSlugs.includes(project.slug));
