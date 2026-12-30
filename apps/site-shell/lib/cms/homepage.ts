import type { Post } from '@/payload-types';
import { formatDate } from '@/lib/format-date';
import { homepageProjects, projectTab, whatsNextTab, type BandTab } from '@/lib/home/band';

import { getCms } from './payload';
import { getPublishedPosts } from './posts';
import { getPublishedProjects } from './projects';

export interface HomePost {
  slug: string;
  title: string;
  summary: string;
  date: string;
  rawDate: string;
  /** Names of the projects it is about, published ones only. */
  projects: string[];
}

export interface Homepage {
  tabs: BandTab[];
  posts: HomePost[];
  /** Is there a published project that has no tab? */
  hasMoreProjects: boolean;
}

const POSTS = 4;
const PROJECTS_PER_POST = 2;

/** `post` has been through `withPublishedLinks`, so a draft isn't among its projects. */
export const toHomePost = (post: Post): HomePost => ({
  slug: post.slug,
  title: post.title || 'Untitled Post',
  summary: post.description ?? '',
  date: formatDate(post.date),
  rawDate: post.date.slice(0, 10),
  projects: (post.projects ?? [])
    .flatMap((project) => (typeof project === 'object' ? [project.name] : []))
    .slice(0, PROJECTS_PER_POST),
});

/** What's next as published, or its starting words. */
export async function getWhatsNext(): Promise<BandTab> {
  const cms = await getCms();
  const next = await cms.findGlobal({ slug: 'whats-next', depth: 0 });
  return next._status === 'published' ? whatsNextTab(next) : whatsNextTab();
}

/** The published homepage. */
export async function getHomepage(): Promise<Homepage> {
  const projects = await getPublishedProjects();
  const chosen = homepageProjects(projects);
  return {
    tabs: [...chosen.map((project) => projectTab(project)), await getWhatsNext()],
    posts: (await getPublishedPosts()).slice(0, POSTS).map(toHomePost),
    hasMoreProjects: projects.length > chosen.length,
  };
}

/**
 * The homepage as it would be with every draft published (spec 017, FR-023).
 * Only for the preview page, after it has checked that the person is signed in.
 */
export async function getHomepageDraft(): Promise<Homepage> {
  const cms = await getCms();
  const { docs } = await cms.find({ collection: 'projects', draft: true, depth: 1, pagination: false });
  const next = await cms.findGlobal({ slug: 'whats-next', draft: true, depth: 0 });
  return {
    ...(await getHomepage()),
    tabs: [
      ...homepageProjects(docs).map((project) => projectTab(project, project._status !== 'published')),
      whatsNextTab(next, next._status !== 'published'),
    ],
  };
}
