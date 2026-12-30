/**
 * What the pages show of one post wherever it is listed (spec 019), made from
 * its CMS entry and holding nothing else of it. `post` has been through
 * `withPublishedLinks`, so a draft project isn't among its projects.
 */
import { imageOf } from '@/lib/cms/media';
import { formatDate } from '@/lib/format-date';
import type { ProcessedImage } from '@/lib/mdx/types';
import { projectMark, type ProjectMark } from '@/lib/projects/entry';
import type { Post } from '@/payload-types';

import { topicsOf, type Topic } from './topics';

export interface BlogEntry {
  slug: string;
  href: string;
  title: string;
  summary: string;
  date: string;
  rawDate: string;
  cover: ProcessedImage | null;
  topics: Topic[];
  projects: ProjectMark[];
}

export const blogEntry = (post: Post): BlogEntry => ({
  slug: post.slug,
  href: `/blog/${post.slug}`,
  title: post.title || 'Untitled Post',
  summary: post.description ?? '',
  date: formatDate(post.date),
  rawDate: post.date.slice(0, 10),
  cover: imageOf(post.hero?.image),
  topics: topicsOf(post.topics),
  projects: (post.projects ?? []).flatMap((project) => (typeof project === 'object' ? [projectMark(project)] : [])),
});
