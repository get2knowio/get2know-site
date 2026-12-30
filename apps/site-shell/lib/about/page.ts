/** The About page, made from the CMS's single item (spec 019, FR-017 to FR-021). */
import { imageOf } from '@/lib/cms/media';
import type { ProcessedImage } from '@/lib/mdx/types';
import { byOrder, projectMark, type ProjectMark } from '@/lib/projects/entry';
import { PROJECT_FAMILIES, type ProjectFamily } from '@/lib/projects/families';
import type { About, Project } from '@/payload-types';

import { NO_ABOUT, type AboutLinks } from './links';

/** Who a post is by. */
export interface Author {
  name: string;
  role: string | null;
  portrait: ProcessedImage | null;
}

export interface Founder extends Author {
  biography: string | null;
  quote: string | null;
  links: { label: string; url: string }[];
}

export interface AboutFamily {
  id: ProjectFamily;
  label: string;
  title: string | null;
  description: string | null;
  projects: ProjectMark[];
}

export interface AboutPage {
  headline: string;
  introduction: string | null;
  belief: string | null;
  principles: { title: string; text: string }[];
  families: AboutFamily[];
  founder: Founder | null;
  contact: { heading: string | null; text: string | null; button: { label: string; url: string } | null } | null;
}

const words = (value: string | null | undefined): string | null => value?.trim() || null;

/** In the order of the Projects page. */
const FAMILIES: readonly [ProjectFamily, keyof NonNullable<About['families']>][] = [
  ['developer-tools', 'developerTools'],
  ['self-hosted-infrastructure', 'selfHostedInfrastructure'],
  ['applications', 'applications'],
];

/** The founder's section needs a name, because the heading is the name. */
export function founderOf(about: Pick<About, 'founder'>): Founder | null {
  const { founder } = about;
  const name = words(founder?.name);
  if (!founder || !name) return null;
  return {
    name,
    role: words(founder.role),
    portrait: imageOf(founder.portrait),
    biography: words(founder.biography),
    quote: words(founder.quote),
    links: (founder.links ?? []).map(({ label, url }) => ({ label, url })),
  };
}

export const authorOf = (about: Pick<About, 'founder'>): Author | null => {
  const founder = founderOf(about);
  return founder && { name: founder.name, role: founder.role, portrait: founder.portrait };
};

export const aboutLinks = (about: Pick<About, 'founder' | '_status'>): AboutLinks =>
  about._status === 'published' ? { hasPage: true, hasFounder: founderOf(about) !== null } : NO_ABOUT;

/** `projects` are published ones only. */
export function aboutPage(about: About, projects: readonly Project[]): AboutPage {
  const listed = projects.filter(({ lifecycle }) => lifecycle !== 'archived').toSorted(byOrder);
  const contact = about.contact;
  const label = words(contact?.buttonLabel);
  const url = words(contact?.buttonUrl);
  const box = { heading: words(contact?.heading), text: words(contact?.text), button: label && url ? { label, url } : null };
  return {
    headline: about.headline,
    introduction: words(about.introduction),
    belief: words(about.belief),
    principles: (about.principles ?? []).map(({ title, text }) => ({ title, text })),
    families: FAMILIES.flatMap(([id, field]) => {
      const title = words(about.families?.[field]?.title);
      const description = words(about.families?.[field]?.description);
      if (!title && !description) return [];
      const own = listed.filter(({ family }) => family === id).map(projectMark);
      return [{ id, label: PROJECT_FAMILIES[id], title, description, projects: own }];
    }),
    founder: founderOf(about),
    contact: box.heading || box.text || box.button ? box : null,
  };
}
