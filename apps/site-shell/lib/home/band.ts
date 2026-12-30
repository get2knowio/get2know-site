/**
 * What the homepage's band shows, made from CMS entries (spec 017). Nothing
 * here names a project: a tab is a published project with its homepage switch
 * on, and the last one is always What's next.
 */
import { groundOf, STUDIO_GROUND, type Ground } from '@/lib/design/project-palette';
import { publicLogo, publicScreenshot, type ArtworkCopy, type ArtworkImage } from '@/lib/cms/public-artwork';
import { PROJECT_FAMILIES } from '@/lib/projects/families';
import type { Project, WhatsNext } from '@/payload-types';

import { WHATS_NEXT_START, WHATS_NEXT_TAB } from './whats-next';

export interface BandHeading {
  /** Whether it starts with "get 2 know", drawn as the studio's lettering. */
  hasMark: boolean;
  /** Stays put while the words after it are typed: "your " for a project. */
  lead: string;
  words: string;
  isUnderlined: boolean;
}

export type BandPicture =
  | { kind: 'screenshot'; image: ArtworkImage }
  | { kind: 'terminal'; code: string };

export interface BandTab {
  /** The project's slug, or `whats-next`. */
  id: string;
  name: string;
  family: string | null;
  isDraft: boolean;
  ground: Ground;
  heading: BandHeading;
  line: string | null;
  link: { href: string; label: string; logo: ArtworkImage | null } | null;
  picture: BandPicture | null;
}

/** The whole heading as one sentence, for people who hear the page. */
export const spokenHeading = ({ hasMark, lead, words }: BandHeading): string =>
  `${hasMark ? 'get to know ' : ''}${lead}${words}`;

/** The projects with a tab, in the CMS's order. Those without a number come last. */
export const homepageProjects = <T extends Pick<Project, 'name' | 'onHomepage' | 'order'>>(projects: readonly T[]): T[] =>
  projects
    .filter((project) => project.onHomepage)
    // Without a number, both are Infinity, and `||` goes on from NaN to the name.
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name, 'en'));

const logoOf = (project: Project) => publicLogo(project.logo, project.name);

const screenshotOf = (project: Project) =>
  project.picture?.kind === 'screenshot' ? publicScreenshot(project.picture.screenshot) : null;

function pictureOf(project: Project): BandPicture | null {
  const screenshot = screenshotOf(project);
  if (screenshot) return { kind: 'screenshot', image: screenshot.image };
  const code = project.picture?.kind === 'terminal' ? project.picture.terminal?.replace(/\s+$/, '') : '';
  return code ? { kind: 'terminal', code } : null;
}

/** The files the band needs beside the page: these projects' artwork and no other. */
export const artworkForBand = (projects: readonly Project[]): ArtworkCopy[] =>
  homepageProjects(projects).flatMap((project) => [
    ...(logoOf(project)?.copies ?? []),
    ...(screenshotOf(project)?.copies ?? []),
  ]);

export function projectTab(project: Project, isDraft = false): BandTab {
  return {
    id: project.slug,
    name: project.name,
    family: project.family ? PROJECT_FAMILIES[project.family] : null,
    isDraft,
    ground: groundOf(project.color),
    // Only a draft can be without a phrase.
    heading: { hasMark: true, lead: 'your ', words: `${project.phrase?.trim() ?? ''}.`, isUnderlined: true },
    line: project.summary,
    link: { href: `/projects/${project.slug}`, label: project.name, logo: logoOf(project)?.image ?? null },
    picture: pictureOf(project),
  };
}

type WhatsNextWords = Pick<WhatsNext, 'headline' | 'line' | 'linkLabel' | 'linkUrl'>;

export function whatsNextTab(words: WhatsNextWords = WHATS_NEXT_START, isDraft = false): BandTab {
  const headline = words.headline.trim();
  const rest = headline.replace(/^get 2 know\s+/i, '');
  return {
    id: WHATS_NEXT_TAB,
    name: "What's next",
    family: null,
    isDraft,
    ground: STUDIO_GROUND,
    heading: { hasMark: rest !== headline, lead: '', words: rest, isUnderlined: false },
    line: words.line ?? null,
    link: words.linkUrl && words.linkLabel ? { href: words.linkUrl, label: words.linkLabel, logo: null } : null,
    picture: null,
  };
}
