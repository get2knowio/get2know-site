import { Rss } from 'lucide-react';

import { LogoWords } from '@/components/ui/Logo';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { BlogEntry } from '@/lib/blog/entry';
import { groundOf, groundStyle } from '@/lib/design/project-palette';

import { BlogList } from './BlogList';

/** The blog's front page (spec 019). */
export function BlogView({ posts }: { posts: readonly BlogEntry[] }) {
  return (
    <div className="g2k-container site-page">
      <SectionHeading
        as="h1"
        eyebrow="Blog"
        title={
          <>
            We’re up{' '}
            <span className="site-nowrap">
              <span className="sr-only">2 know </span>
              <LogoWords from="2" /> good.
            </span>
          </>
        }
        lead="Notes on agentic engineering, self-hosting and the software we build, written while we’re still figuring it out."
      />
      {posts.length > 0 ? (
        <BlogList posts={posts} />
      ) : (
        <p className="site-blog-empty body muted">Nothing here yet. It’s on the list.</p>
      )}
      <section className="site-follow g2k-ground" style={groundStyle(groundOf(null))} aria-labelledby="follow-along">
        <div>
          <h2 id="follow-along" className="display-sm">
            Follow along.
          </h2>
          <p className="body">New posts by RSS. No newsletter, no tracking.</p>
        </div>
        {/* The feed isn't a page, so it isn't fetched ahead like one. */}
        <a className="g2k-btn g2k-btn-primary label" href="/rss.xml">
          Subscribe by RSS
          <Rss aria-hidden="true" strokeWidth={1.5} />
        </a>
      </section>
    </div>
  );
}
