/** The three families a project can be in (spec 013, FR-005), as the site names them. */
export const PROJECT_FAMILIES = {
  'developer-tools': 'Developer tools',
  'self-hosted-infrastructure': 'Self-hosted infrastructure',
  applications: 'Applications',
} as const;

export type ProjectFamily = keyof typeof PROJECT_FAMILIES;

/** How the Projects page introduces each family, in the order it shows them (spec 018, FR-002). */
export const FAMILY_SECTIONS: readonly { id: ProjectFamily; title: string; intro: string; more: string }[] = [
  {
    id: 'developer-tools',
    title: 'Tools for builders',
    intro: 'Developer tools for building, running and trusting software with agents, on infrastructure you control.',
    more: 'More developer tools',
  },
  {
    id: 'self-hosted-infrastructure',
    title: 'Infra for independence',
    intro: 'Self-hosted infrastructure. Your hardware, your applications, your rules.',
    more: 'More self-hosted infrastructure',
  },
  {
    id: 'applications',
    title: 'Apps for everyday life',
    intro: 'Human-first applications. No developer tooling required.',
    more: 'More applications',
  },
];
