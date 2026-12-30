import type { BlogEntry } from './entry';

export interface YearOfPosts {
  /** Only where it differs from the post before (spec 019, FR-003). */
  year: string | null;
  posts: BlogEntry[];
}

export interface ArrangedPosts {
  latest: BlogEntry | null;
  rest: YearOfPosts[];
}

/** `posts` newest first: the first one large, and the rest by year. */
export function arrange(posts: readonly BlogEntry[], topic: string | null): ArrangedPosts {
  const [latest = null, ...others] = topic ? posts.filter((post) => post.topics.some(({ id }) => id === topic)) : posts;
  const rest: YearOfPosts[] = [];
  let year = latest?.rawDate.slice(0, 4);
  for (const post of others) {
    const own = post.rawDate.slice(0, 4);
    const last = rest.at(-1);
    if (own !== year || !last) rest.push({ year: own === year ? null : own, posts: [post] });
    else last.posts.push(post);
    year = own;
  }
  return { latest, rest };
}
