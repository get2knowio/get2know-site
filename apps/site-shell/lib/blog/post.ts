/** One post's page, made from its CMS entry (spec 019). */
import { headingsIn, type Heading } from '@/lib/rich-text/headings';
import type { Post } from '@/payload-types';

import type { Author } from '../about/page';
import { blogEntry, type BlogEntry } from './entry';
import { readingMinutes } from './reading-time';

export interface PostPage extends BlogEntry {
  body: Post['body'];
  minutes: number;
  /** The main sections, or none if there are too few to need a list. */
  sections: Heading[];
  author: Author | null;
  keepReading: BlogEntry[];
}

const SECTIONS_WORTH_LISTING = 3;
const KEEP_READING = 2;

/** Two others: first those about the same project, then the same topic, then the newest. */
export function keepReading(post: BlogEntry, newestFirst: readonly BlogEntry[]): BlogEntry[] {
  const closeness = (other: BlogEntry): number => {
    if (other.projects.some(({ slug }) => post.projects.some((own) => own.slug === slug))) return 2;
    return other.topics.some(({ id }) => post.topics.some((own) => own.id === id)) ? 1 : 0;
  };
  return newestFirst
    .filter(({ slug }) => slug !== post.slug)
    .toSorted((a, b) => closeness(b) - closeness(a))
    .slice(0, KEEP_READING);
}

export function postPage(post: Post, around: { posts: readonly Post[]; author: Author | null }): PostPage {
  const entry = blogEntry(post);
  const sections = [...headingsIn(post.body).values()].filter(({ level }) => level === 2);
  return {
    ...entry,
    body: post.body,
    minutes: readingMinutes(post.body),
    sections: sections.length >= SECTIONS_WORTH_LISTING ? sections : [],
    author: around.author,
    keepReading: keepReading(entry, around.posts.map(blogEntry)),
  };
}
