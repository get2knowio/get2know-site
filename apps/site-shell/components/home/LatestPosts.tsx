import Link from 'next/link';

import { ButtonLink } from '@/components/ui/ButtonLink';
import { LogoWords } from '@/components/ui/Logo';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { HomePost } from '@/lib/cms/homepage';

/** The newest posts, the first one larger. */
export function LatestPosts({ posts }: { posts: HomePost[] }) {
  if (posts.length === 0) return null;
  return (
    <section className="site-section site-latest" aria-labelledby="latest-posts-heading">
      <div>
        <SectionHeading
          id="latest-posts-heading"
          eyebrow="From the blog"
          title={
            <>
              <span className="site-latest__heading-line">
                We’re up{' '}
                <span className="site-nowrap">
                  <span className="sr-only">2 know </span>
                  <LogoWords from="2" /> good,
                </span>{' '}
              </span>
              <span className="site-latest__heading-line">read all about it.</span>
            </>
          }
        />
        <p className="site-more">
          <ButtonLink href="/blog" variant="quiet" arrow>
            Browse the blog
          </ButtonLink>
        </p>
      </div>
      <ul className="site-latest__list">
        {posts.map((post, i) => (
          <li key={post.slug}>
            <Link className="site-latest__post" href={`/blog/${post.slug}`}>
              <p className="meta muted">
                <time dateTime={post.rawDate}>{post.date}</time>
                {post.projects.map((name) => ` · ${name}`)}
              </p>
              <h3 className={`site-latest__title ${i === 0 ? 'display-sm' : 'heading'}`}>{post.title}</h3>
              {post.summary ? <p className={`muted ${i === 0 ? 'body' : 'body-sm'}`}>{post.summary}</p> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
