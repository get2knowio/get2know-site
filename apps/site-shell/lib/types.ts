export type NavigationPath = '/projects' | '/blog' | '/about' | `https://${string}`;

export type NavigationLink = {
  label: string;
  path: NavigationPath;
  description?: string;
  order: number;
  isPrimary: boolean;
};

export type SiteMetadata = {
  title: string;
  description: string;
  ogImage: string;
  /** Canonical host URL for SEO (e.g., 'https://get2know.io') */
  canonicalHost?: string;
  /** Site locale for OpenGraph (e.g., 'en_US') */
  locale?: string;
};

export type FooterLink = {
  label: string;
  href: string;
};

export type FooterContent = {
  text: string;
  groups: { title: string; links: FooterLink[] }[];
};

export type PlaceholderLayoutSlotId = 'hero' | 'body-grid' | 'callout' | 'footer';

export type PlaceholderLayoutSlot = {
  id: PlaceholderLayoutSlotId;
  description: string;
};

export type PlaceholderCTA = {
  label: string;
  href: string;
};

export type PlaceholderSlug = 'home' | 'blog' | 'projects';

export type PlaceholderPage = {
  slug: PlaceholderSlug;
  title: string;
  description: string;
  layoutSlots: PlaceholderLayoutSlot[];
  cta?: PlaceholderCTA;
  status?: 'placeholder' | 'content-ready';
};

export type SiteShellLayout = {
  id: 'site-shell';
  brandName: string;
  navigationLinks: NavigationLink[];
  metadata: SiteMetadata;
  footer: FooterContent;
};
