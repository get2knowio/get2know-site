/**
 * The rendered blog post article, shared by the published route
 * (`/blog/[slug]`) and the CMS draft-preview route (`/preview/blog/[slug]`) so
 * an author previews the exact markup visitors get (FR-016).
 */

import { BlogPostHeader, BlogPostNav } from '@/components/blog-post';
import { LexicalRenderer } from '@/components/blog-post/lexical-renderer';
import type { CmsPostPage } from '@/lib/cms/view-models';

export interface BlogPostArticleProps {
  post: CmsPostPage;
  /** Marks the article as a draft render — for styling/automation hooks. */
  preview?: boolean;
}

export function BlogPostArticle({ post, preview = false }: BlogPostArticleProps) {
  return (
    <article className="max-w-3xl mx-auto px-4 py-8" {...(preview ? { 'data-preview': '' } : {})}>
      <BlogPostHeader
        title={post.title}
        formattedDate={post.formattedDate}
        rawDate={post.rawDate}
        description={post.description}
        heroImage={post.heroImage}
      />
      {/*
       * `prose` is load-bearing, not decoration. LexicalRenderer emits bare
       * semantic tags (<h2>, <ul>, <blockquote>, <hr>) with no classes, and
       * Tailwind's preflight resets headings to inherit their size and weight —
       * so without the typography plugin every heading renders identically to a
       * paragraph and the post reads as one undifferentiated wall of text.
       * These are the same classes the pre-CMS MDX path used (BlogPostBody).
       *
       * Safe for the blocks: @tailwindcss/typography scopes its rules with
       * `:where()` (zero specificity), so the explicit classes on the code and
       * diagram blocks still win.
       */}
      <div className="prose prose-lg dark:prose-invert max-w-none">
        <LexicalRenderer data={post.body} />
      </div>
      <BlogPostNav />
    </article>
  );
}
