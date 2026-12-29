/**
 * The rendered blog post article, shared by the published route
 * (`/blog/[slug]`) and the CMS draft-preview route (`/preview/blog/[slug]`) so
 * an author previews the exact markup visitors get (FR-016).
 */

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { CoverImage } from '@/components/ui/CoverImage';
import { RichText } from '@/components/ui/RichText';
import type { CmsPostPage } from '@/lib/cms/view-models';

export interface BlogPostArticleProps {
  post: CmsPostPage;
  /** Marks the article as a draft render — for styling/automation hooks. */
  preview?: boolean;
}

export function BlogPostArticle({ post, preview = false }: BlogPostArticleProps) {
  return (
    <article className="g2k-container site-page site-post" {...(preview ? { 'data-preview': '' } : {})}>
      <header className="site-post__head">
        <h1 className="display-lg">{post.title}</h1>
        <p className="meta muted">
          <time dateTime={post.rawDate}>{post.formattedDate}</time>
        </p>
        {post.description ? <p className="lead muted">{post.description}</p> : null}
      </header>
      {post.heroImage ? (
        <div className="site-post__cover">
          <CoverImage image={post.heroImage} sizes="(max-width: 1000px) 100vw, 960px" priority />
        </div>
      ) : null}
      <div className="site-post__body">
        <RichText data={post.body} />
      </div>
      <nav className="site-post__end" aria-label="Blog">
        <Link href="/blog" className="g2k-btn g2k-btn-quiet label">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          Back to Blog
        </Link>
      </nav>
    </article>
  );
}
