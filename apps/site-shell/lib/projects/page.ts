/** Everything on one project's page, made from its CMS entry (spec 018). */
import { pictureOf, whatsNextTab, type BandPicture, type BandTab } from '@/lib/home/band';
import type { Post, Project } from '@/payload-types';

import { projectEntry, type ProjectEntry } from './entry';
import { PROJECT_FAMILIES, type ProjectFamily } from './families';
import type { GitHubFacts } from './github';
import { nextProject } from './list';

export interface ProjectLink {
  label: string;
  url: string;
  isPrimary: boolean;
}

interface Step {
  title: string;
  text: string;
}

export interface ProjectFacts {
  repository: string | null;
  /** As GitHub had them, or null when it had none or didn't answer. */
  gitHub: GitHubFacts | null;
  runsOn: string | null;
}

export interface RelatedProject extends ProjectEntry {
  /** How the two fit together, or its summary. */
  note: string;
}

export interface ProjectPage extends ProjectEntry {
  family: { id: ProjectFamily; label: string } | null;
  links: ProjectLink[];
  picture: BandPicture | null;
  /** Each section is null when there is nothing in it. */
  whatItDoes: { heading: string | null; lead: string | null; benefits: Step[] } | null;
  howItWorks: { heading: string | null; steps: Step[] } | null;
  gettingStarted: { heading: string | null; steps: string[]; code: string | null } | null;
  facts: ProjectFacts | null;
  details: Project['details'];
  tags: string[];
  related: RelatedProject[];
  posts: { slug: string; title: string; date: string }[];
  /** The next project, or What's next after the last one. */
  next: { project: ProjectEntry } | { whatsNext: BandTab };
}

const POSTS = 3;

const text = (value: string | null | undefined): string | null => value?.trim() || null;

/** Does the write-up say anything? An empty editor still saves one empty paragraph. */
export function hasWords(details: Project['details']): boolean {
  const says = (node: unknown): boolean => {
    if (typeof node !== 'object' || node === null) return false;
    const { type, text: words, children } = node as { type?: string; text?: string; children?: unknown[] };
    return type === 'block' || Boolean(words?.trim()) || (children ?? []).some(says);
  };
  return says(details?.root);
}

export interface PageSources {
  /** Published projects. */
  projects: readonly Project[];
  /** Published posts, newest first. */
  posts: readonly Post[];
  whatsNext?: BandTab;
  gitHub: GitHubFacts | null;
}

const isAbout = (post: Post, project: Project): boolean =>
  (post.projects ?? []).some((one) => (typeof one === 'object' ? one.id : one) === project.id);

/** For a published page, `project` and `posts` have been through `withPublishedLinks`. */
export function projectPage(project: Project, sources: PageSources): ProjectPage {
  const { whatItDoes, howItWorks, gettingStarted } = project;
  const does = {
    heading: text(whatItDoes?.heading),
    lead: text(whatItDoes?.lead),
    benefits: (whatItDoes?.benefits ?? []).map(({ title, text: words }) => ({ title, text: words })),
  };
  const works = {
    heading: text(howItWorks?.heading),
    steps: (howItWorks?.steps ?? []).map(({ title, text: words }) => ({ title, text: words })),
  };
  const starts = {
    heading: text(gettingStarted?.heading),
    steps: (gettingStarted?.steps ?? []).map((step) => step.text),
    code: gettingStarted?.code?.trim() ? gettingStarted.code.replace(/\s+$/, '') : null,
  };
  const repository = text(project.repository);
  const runsOn = text(project.runsOn);
  const following = nextProject(sources.projects, project);

  return {
    ...projectEntry(project),
    family: project.family ? { id: project.family, label: PROJECT_FAMILIES[project.family] } : null,
    links: (project.links ?? [])
      .map(({ label, url, type }) => ({ label, url, isPrimary: type === 'primary' }))
      .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
    picture: pictureOf(project),
    whatItDoes: does.heading || does.lead || does.benefits.length > 0 ? does : null,
    howItWorks: works.steps.length > 0 ? works : null,
    gettingStarted: starts.steps.length > 0 || starts.code ? starts : null,
    facts: repository || runsOn ? { repository, gitHub: sources.gitHub, runsOn } : null,
    details: hasWords(project.details) ? project.details : null,
    tags: (project.tags ?? []).map(({ tag }) => tag),
    related: (project.related ?? []).flatMap(({ project: other, note }) =>
      typeof other === 'object' && other ? [{ ...projectEntry(other), note: text(note) ?? other.summary }] : [],
    ),
    posts: sources.posts
      .filter((post) => isAbout(post, project))
      .slice(0, POSTS)
      .map(({ slug, title, date }) => ({ slug, title: title || 'Untitled Post', date })),
    next: following ? { project: projectEntry(following) } : { whatsNext: sources.whatsNext ?? whatsNextTab() },
  };
}
