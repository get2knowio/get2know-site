import { Swatch } from '@/components/projects/ProjectMarks';
import type { BlogEntry } from '@/lib/blog/entry';

export interface PostMetaProps {
  post: Pick<BlogEntry, 'date' | 'rawDate' | 'topics' | 'projects'>;
  /** Left out where the date or the topic already stands beside it. */
  hides?: 'date' | 'topic';
}

/** A post's date, first topic and projects, on one line that wraps. */
export function PostMeta({ post, hides }: PostMetaProps) {
  const { date, rawDate, topics, projects } = post;
  const topic = hides === 'topic' ? null : topics[0];
  if (hides === 'date' && !topic && projects.length === 0) return null;
  return (
    <p className="site-post-meta meta muted">
      {hides === 'date' ? null : <time dateTime={rawDate}>{date}</time>}
      {topic ? <span>{topic.label}</span> : null}
      {projects.map(({ slug, name, color }) => (
        <span key={slug} className="site-post-project">
          <Swatch color={color} />
          {name}
        </span>
      ))}
    </p>
  );
}
