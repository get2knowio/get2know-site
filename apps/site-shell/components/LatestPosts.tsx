import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { BlogIndexEntry } from '@/lib/mdx/types';

export function LatestPosts({ posts }: { posts: BlogIndexEntry[] }) {
  return (
    <section className="site-section" aria-labelledby="latest-posts-heading">
      <SectionHeading
        id="latest-posts-heading"
        title="Notes from the Field"
        lead="Experiments, learnings, and the occasional working solution. Written from the workshop floor."
      />
      <div className="site-grid">
        {posts.map((post) => (
          <Card
            key={post.slug}
            href={post.url}
            title={post.title}
            text={post.summary}
            meta={post.formattedDate}
            image={post.heroImage ?? null}
          />
        ))}
      </div>
      <p className="site-more">
        <ButtonLink href="/blog" variant="quiet" arrow>
          View all posts
        </ButtonLink>
      </p>
    </section>
  );
}
