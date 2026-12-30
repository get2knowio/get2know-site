'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

import { CoverImage } from '@/components/ui/CoverImage';
import { FilterButtons } from '@/components/ui/FilterButtons';
import type { BlogEntry } from '@/lib/blog/entry';
import { arrange } from '@/lib/blog/list';
import { topicsIn } from '@/lib/blog/topics';

import { PostMeta } from './PostMeta';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
  };
}

/** The topic in the address, so that a link can open the blog with one picked. */
function useTopicInAddress(): [string, (topic: string | null) => void] {
  // A link to this same page changes this, and then the address is read again.
  useParams();
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => '',
  );
  const pick = (topic: string | null) => {
    window.history.replaceState(null, '', topic ? `#${topic}` : window.location.pathname);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  return [hash, pick];
}

function Latest({ post }: { post: BlogEntry }) {
  const { href, title, summary, cover, topics } = post;
  return (
    <article className={`site-latest-post${cover ? '' : ' site-latest-post-plain'}`}>
      {cover ? <CoverImage image={cover} sizes="(min-width: 860px) 640px, 100vw" priority /> : null}
      <div className="site-latest-post__copy">
        <p className="g2k-eyebrow eyebrow">Latest{topics[0] ? ` · ${topics[0].label}` : ''}</p>
        <h2 className="display-md">
          <Link href={href} className="site-stretch">
            {title}
          </Link>
        </h2>
        {summary ? <p className="body muted">{summary}</p> : null}
        <PostMeta post={post} hides="topic" />
        {/* The title is the link; this only points the eye to it. */}
        <p className="site-latest-post__more label" aria-hidden="true">
          Read the post
          <ArrowRight strokeWidth={1.5} />
        </p>
      </div>
    </article>
  );
}

function Row({ post }: { post: BlogEntry }) {
  const { href, title, summary, date, rawDate } = post;
  return (
    <li className="site-post-row">
      <time className="meta muted" dateTime={rawDate}>
        {date}
      </time>
      <div className="site-post-row__copy">
        <h3 className="heading">
          <Link href={href} className="site-stretch">
            {title}
          </Link>
        </h3>
        {summary ? <p className="body-sm muted">{summary}</p> : null}
      </div>
      <PostMeta post={post} hides="date" />
    </li>
  );
}

/** The newest post large, the others by year, and a button for each topic (spec 019, FR-002 to FR-006). */
export function BlogList({ posts }: { posts: readonly BlogEntry[] }) {
  const [hash, pickInAddress] = useTopicInAddress();
  const [said, setSaid] = useState('');
  const topics = topicsIn(posts);
  // One topic is nothing to choose between.
  const picked = topics.length > 1 ? (topics.find(({ id }) => id === hash)?.id ?? null) : null;
  const { latest, rest } = arrange(posts, picked);

  const pick = (id: string | null) => {
    pickInAddress(id);
    const topic = topics.find((one) => one.id === id);
    const count = topic ? posts.filter((post) => post.topics.some((own) => own.id === id)).length : posts.length;
    setSaid(`Showing ${count} ${count === 1 ? 'post' : 'posts'}${topic ? ` about ${topic.label}` : ''}.`);
  };

  return (
    <>
      {topics.length > 1 ? (
        <FilterButtons label="Show posts by topic" all="All" options={topics} picked={picked} onPick={pick} />
      ) : null}
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {latest ? <Latest post={latest} /> : null}
      {rest.map(({ year, posts: ofYear }) => (
        <div key={year ?? 'latest'} className="site-year">
          {year ? <h2 className="g2k-eyebrow eyebrow">{year}</h2> : null}
          <ul className="site-post-rows">
            {ofYear.map((post) => (
              <Row key={post.slug} post={post} />
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
