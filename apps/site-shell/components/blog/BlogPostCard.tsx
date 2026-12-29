/**
 * One post in the blog's list
 * @see /specs/005-build-blog-index/research.md
 */
import Link from 'next/link';

import { CoverImage } from '@/components/ui/CoverImage';
import type { BlogIndexEntry } from '@/lib/mdx/types';

export default function BlogPostCard({ post }: { post: BlogIndexEntry }) {
  return (
    <Link href={post.url} className="site-post-row">
      {post.heroImage ? (
        <CoverImage image={post.heroImage} sizes="(max-width: 720px) 100vw, 280px" className="g2k-card__cover" />
      ) : null}
      <div className="site-post-row__copy">
        <h2 className="site-post-row__title display-sm">{post.title}</h2>
        <p className="meta muted">
          <time dateTime={post.rawDate}>{post.formattedDate}</time>
        </p>
        <p className="body muted">{post.summary}</p>
      </div>
    </Link>
  );
}
