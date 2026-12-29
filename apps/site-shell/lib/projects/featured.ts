/**
 * The project cards written into today's homepage. Only the page imports this,
 * on the server, so a card that isn't shown isn't in the site's files either
 * (spec 014, FR-005). The redesign replaces it with the CMS entries.
 */
export type FeaturedStatus = 'ready' | 'in-progress' | 'coming-soon';

export interface FeaturedProject {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  glowColor: string;
  icon: 'code' | 'zap' | 'settings' | 'radio';
  tags: string[];
  status: FeaturedStatus;
}

const FEATURED: FeaturedProject[] = [
  {
    id: 'remo',
    name: 'Remo',
    slug: 'remo',
    description: 'Automated cloud dev server provisioning with DevContainers and persistent sessions.',
    color: 'g2k-teal',
    glowColor: 'rgba(var(--g2k-teal), 0.3)',
    icon: 'code',
    tags: ['Ansible', 'Hetzner', 'DevContainers'],
    status: 'ready',
  },
  {
    id: 'maverick',
    name: 'Maverick',
    slug: 'maverick',
    description: 'AI-powered development workflow orchestration using autonomous Claude agents.',
    color: 'g2k-brass',
    glowColor: 'rgba(var(--g2k-brass), 0.3)',
    icon: 'settings',
    tags: ['Python', 'Claude AI', 'CLI'],
    status: 'in-progress',
  },
  {
    id: 'deacon',
    name: 'Deacon',
    slug: 'deacon',
    description: 'Fast, lightweight Rust implementation of the DevContainer CLI.',
    color: 'g2k-robot-delta',
    glowColor: 'rgba(var(--g2k-robot-delta), 0.3)',
    icon: 'zap',
    tags: ['Rust', 'DevContainers', 'CLI'],
    status: 'in-progress',
  },
  {
    id: 'newcleus',
    name: 'Newcleus',
    slug: 'newcleus',
    description: "It's a wiki wiki wiki wiki...",
    color: 'g2k-coral',
    glowColor: 'rgba(var(--g2k-coral), 0.3)',
    icon: 'radio',
    tags: ['Node.js', 'TypeScript'],
    status: 'coming-soon',
  },
];

/** The cards whose project is published. */
export const featuredProjects = (publishedSlugs: readonly string[]): FeaturedProject[] =>
  FEATURED.filter((project) => publishedSlugs.includes(project.slug));
