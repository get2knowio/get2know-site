/**
 * One post (spec 019), shared by the published route (`/blog/[slug]`) and the
 * CMS draft preview (`/preview/blog/[slug]`), so an author previews exactly
 * what visitors get.
 */
import Link from 'next/link';

import { PostMeta } from '@/components/blog/PostMeta';
import { ProjectMarks } from '@/components/projects/ProjectMarks';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CoverImage } from '@/components/ui/CoverImage';
import { RichText } from '@/components/ui/RichText';
import type { Author } from '@/lib/about/page';
import type { BlogEntry } from '@/lib/blog/entry';
import type { PostPage } from '@/lib/blog/post';

import { SectionList } from './SectionList';

function Portrait({ author }: { author: Author }) {
  // The name is beside it, so its description would only repeat that.
  return author.portrait ? <CoverImage image={{ ...author.portrait, alt: '' }} sizes="56px" className="site-portrait" /> : null;
}

function Head({ post }: { post: PostPage }) {
  const { title, summary, date, rawDate, minutes, topics, author, cover } = post;
  return (
    <header className="g2k-container site-post__head">
      <Breadcrumb
        items={[{ label: 'Blog', href: '/blog' }, ...topics.slice(0, 1).map(({ label, href }) => ({ label, href }))]}
      />
      <h1 className="display-xl">{title}</h1>
      {summary ? <p className="lead muted">{summary}</p> : null}
      <div className="site-byline">
        {author ? <Portrait author={author} /> : null}
        <div>
          {author ? <p className="label">{author.name}</p> : null}
          <p className="meta muted">
            <time dateTime={rawDate}>{date}</time> · {minutes} min read
          </p>
        </div>
      </div>
      {cover ? (
        <div className="site-post__cover">
          <CoverImage image={cover} sizes="(min-width: 1200px) 1136px, 100vw" priority />
        </div>
      ) : null}
    </header>
  );
}

function End({ post }: { post: PostPage }) {
  const { topics, projects, author } = post;
  if (topics.length === 0 && projects.length === 0 && !author) return null;
  return (
    <footer className="site-post__end">
      {topics.length > 0 ? (
        <ul className="site-topics" aria-label="Topics">
          {topics.map(({ id, label, href }) => (
            <li key={id}>
              <Link href={href} className="site-topic label">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {projects.length > 0 ? (
        <div className="site-post__projects">
          <p className="g2k-eyebrow eyebrow">In this post</p>
          <ProjectMarks projects={projects} label="Projects in this post" />
        </div>
      ) : null}
      {author ? (
        <div className="site-author">
          <Portrait author={author} />
          <div>
            <p className="heading">{author.name}</p>
            {author.role ? <p className="body-sm muted">{author.role}</p> : null}
            <ButtonLink href="/about" variant="quiet" arrow>
              About the studio
            </ButtonLink>
          </div>
        </div>
      ) : null}
    </footer>
  );
}

function KeepReading({ posts }: { posts: readonly BlogEntry[] }) {
  return (
    <section className="site-sunken site-keep-reading" aria-labelledby="keep-reading">
      <div className="g2k-container">
        <h2 id="keep-reading" className="display-sm">
          Keep reading
        </h2>
        <div className="site-keep-reading__posts">
          {posts.map((post) => (
            <article key={post.slug} className="site-keep-reading__post">
              <PostMeta post={post} />
              <h3 className="heading">
                <Link href={post.href} className="site-stretch">
                  {post.title}
                </Link>
              </h3>
              {post.summary ? <p className="body-sm muted">{post.summary}</p> : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PostView({ post, preview = false }: { post: PostPage; preview?: boolean }) {
  return (
    <div className="site-post" {...(preview ? { 'data-preview': '' } : {})}>
      <article>
        <Head post={post} />
        <div className="g2k-container site-post__grid">
          {post.sections.length > 0 ? <SectionList sections={post.sections} /> : null}
          <div className="site-post__body">
            <RichText data={post.body} />
            <End post={post} />
          </div>
        </div>
      </article>
      {post.keepReading.length > 0 ? <KeepReading posts={post.keepReading} /> : null}
    </div>
  );
}
