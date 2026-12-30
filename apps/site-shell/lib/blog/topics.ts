/** The blog's fixed topics (spec 013, FR-018), in the order the blog's buttons have. */
export const TOPICS = [
  { label: 'Agentic engineering', value: 'agentic-engineering' },
  { label: 'Trust by design', value: 'trust-by-design' },
  { label: 'Building platforms', value: 'building-platforms' },
  { label: 'Applied intelligence', value: 'applied-intelligence' },
] as const;

export type TopicId = (typeof TOPICS)[number]['value'];

export interface Topic {
  id: TopicId;
  label: string;
  /** The blog with this topic picked. */
  href: string;
}

const ALL: readonly Topic[] = TOPICS.map(({ label, value }) => ({ id: value, label, href: `/blog#${value}` }));

/** In the order they were picked in the CMS, where the first is the post's label. */
export const topicsOf = (ids: readonly string[] | null | undefined): Topic[] =>
  (ids ?? []).flatMap((id) => ALL.find((topic) => topic.id === id) ?? []);

/** The topics that at least one of these posts has, in the blog's order. */
export const topicsIn = (posts: readonly { topics: readonly Topic[] }[]): Topic[] =>
  ALL.filter((topic) => posts.some((post) => post.topics.some(({ id }) => id === topic.id)));
