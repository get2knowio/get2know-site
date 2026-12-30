/**
 * One project's page (spec 018), shared by the published route
 * (`/projects/[slug]`) and the CMS draft preview (`/preview/projects/[slug]`),
 * so an author previews exactly what visitors get. A section with nothing in it
 * isn't there.
 */
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { ProjectLogo } from '@/components/ui/ArrowLink';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { LifecycleBadge } from '@/components/ui/LifecycleBadge';
import { LogoWordsShape } from '@/components/ui/Logo';
import { RichText } from '@/components/ui/RichText';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TagList } from '@/components/ui/TagList';
import { formatDate } from '@/lib/format-date';
import { groundStyle } from '@/lib/design/project-palette';
import type { ProjectPage } from '@/lib/projects/page';

import ClimaxFlowDiagram from './ClimaxFlowDiagram';
import { KnowLine } from './KnowLine';
import MaverickFlowDiagram from './MaverickFlowDiagram';
import MaverickInnovations from './MaverickInnovations';
import { NextProjectBox, WhatsNextBox } from './ProjectBox';
import { ProjectFacts } from './ProjectFacts';
import { ProjectLinks } from './ProjectLinks';
import { ProjectRows } from './ProjectRows';

/** What a `projectDiagram` block can name. The CMS stores these names. */
const DRAWINGS = { ClimaxFlowDiagram, MaverickFlowDiagram, MaverickInnovations };

function Hero({ project }: { project: ProjectPage }) {
  const { slug, name, logo, lifecycle, family, phrase, summary, links, picture, ground } = project;
  const title = logo ? <ProjectLogo logo={logo} /> : name;
  return (
    <header className="site-project-hero g2k-ground" style={groundStyle(ground)}>
      <div className="site-project-hero__copy">
        <div className="site-project-hero__id">
          <h1 className={phrase || logo ? 'site-project-hero__name' : 'site-project-hero__know'}>{title}</h1>
          <LifecycleBadge lifecycle={lifecycle} />
          {family ? <span className="site-project-hero__family meta">{family.label}</span> : null}
        </div>
        {phrase ? <KnowLine phrase={phrase} className="site-project-hero__know" /> : null}
        <p className="site-project-hero__summary lead">{summary}</p>
        {links.length > 0 ? <ProjectLinks slug={slug} links={links} /> : null}
      </div>
      {picture?.kind === 'screenshot' ? (
        <div className="site-project-hero__shot">
          {/* eslint-disable-next-line @next/next/no-img-element -- the sizes are made with the site */}
          <img {...picture.image} alt={picture.image.alt} sizes="(min-width: 1200px) 1100px, 100vw" decoding="async" />
        </div>
      ) : null}
      {picture?.kind === 'terminal' ? (
        <div className="site-project-hero__terminal">
          <CodeBlock code={picture.code} language="bash" title="Example" />
        </div>
      ) : null}
    </header>
  );
}

/** A section's own name goes above its heading, or stands in for it. */
const headingOf = (name: string, heading: string | null) =>
  heading ? { eyebrow: name, title: heading } : { title: name };

function WhatItDoes({ section }: { section: NonNullable<ProjectPage['whatItDoes']> }) {
  return (
    <section className="g2k-container site-section" aria-labelledby="what-it-does">
      <SectionHeading id="what-it-does" {...headingOf('What it does', section.heading)} lead={section.lead} />
      {section.benefits.length > 0 ? (
        <div className="site-benefits">
          {section.benefits.map(({ title, text }) => (
            <div key={title} className="site-benefit">
              <h3 className="display-sm">{title}</h3>
              <p className="body muted">{text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function HowItWorks({ project, section }: { project: ProjectPage; section: NonNullable<ProjectPage['howItWorks']> }) {
  const { steps } = section;
  const across = steps.length > 4 ? 3 : steps.length;
  return (
    <section className="site-section site-sunken" aria-labelledby="how-it-works">
      <div className="g2k-container">
        <SectionHeading id="how-it-works" {...headingOf('How it works', section.heading)} />
        <ol className={`site-steps site-steps-${across}${steps.length > 4 ? '' : ' site-steps-joined'}`}>
          {steps.map(({ title, text }, i) => (
            <li
              key={title}
              {...(i === steps.length - 1
                ? { className: 'site-step g2k-ground', style: groundStyle(project.ground) }
                : { className: 'site-step' })}
            >
              <span className="meta" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="heading">{title}</h3>
              <p className="body-sm">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function GettingStarted({ section }: { section: NonNullable<ProjectPage['gettingStarted']> }) {
  return (
    <section aria-labelledby="getting-started">
      <SectionHeading id="getting-started" {...headingOf('Getting started', section.heading)} />
      {section.steps.length > 0 ? (
        <ol className="site-start body">
          {section.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      ) : null}
      {section.code ? (
        <div className="site-start__code">
          <CodeBlock code={section.code} language="bash" title="Quick start" />
        </div>
      ) : null}
    </section>
  );
}

function Related({ project }: { project: ProjectPage }) {
  const { related, posts } = project;
  return (
    <div className="g2k-container site-section site-related">
      {related.length > 0 ? (
        <section aria-labelledby="works-well-with">
          <h2 id="works-well-with" className="heading">
            Works well with
          </h2>
          <ProjectRows projects={related} isNarrow />
        </section>
      ) : null}
      {posts.length > 0 ? (
        <section aria-labelledby="from-the-blog">
          <h2 id="from-the-blog" className="heading">
            From the blog
          </h2>
          <ul className="site-rows site-rows-narrow">
            {posts.map((post) => (
              <li key={post.slug} className="site-row">
                <Link href={`/blog/${post.slug}`} className="site-row__name heading site-stretch">
                  {post.title}
                </Link>
                <p className="site-row__text body-sm muted">
                  <time dateTime={post.date.slice(0, 10)}>{formatDate(post.date)}</time>
                </p>
                <ArrowRight aria-hidden="true" strokeWidth={1.5} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export interface ProjectPageViewProps {
  project: ProjectPage;
  /** Marks the page as a draft render, for styling and automation hooks. */
  preview?: boolean;
}

export function ProjectPageView({ project, preview = false }: ProjectPageViewProps) {
  const { name, family, ground, hasColor, whatItDoes, howItWorks, gettingStarted, details, tags, next } = project;
  const facts = project.facts ? <ProjectFacts facts={project.facts} lifecycle={project.lifecycle} /> : null;
  const writeUp = details ? (
    <section className="site-project__body" aria-label={`More about ${name}`}>
      <RichText data={details} linksInNewTab drawings={DRAWINGS} />
    </section>
  ) : null;
  // The facts stand beside the first of these two that there is.
  const beside = gettingStarted ? <GettingStarted section={gettingStarted} /> : writeUp;
  return (
    <div className="site-page site-project" {...(preview ? { 'data-preview': '' } : {})}>
      {/* The menu's logo takes the project's color. */}
      {hasColor ? <style>{`:root{--pick:${ground.ground};--pick-ink:${ground.text}}`}</style> : null}
      <LogoWordsShape />
      <div className="g2k-container">
        <Breadcrumb
          items={[
            { label: 'Projects', href: '/projects' },
            ...(family ? [{ label: family.label, href: `/projects#${family.id}` }] : []),
            { label: name },
          ]}
        />
      </div>
      <article>
        <Hero project={project} />
        {whatItDoes ? <WhatItDoes section={whatItDoes} /> : null}
        {howItWorks ? <HowItWorks project={project} section={howItWorks} /> : null}
        {beside ?? facts ? (
          <div className={`g2k-container site-section${beside && facts ? ' site-beside' : ''}`}>
            {beside}
            {facts}
          </div>
        ) : null}
        {gettingStarted && writeUp ? <div className="g2k-container site-section">{writeUp}</div> : null}
        {tags.length > 0 ? (
          <div className="g2k-container">
            <section className="site-project__tags" aria-labelledby="technologies">
              <h2 id="technologies" className="heading">
                Technologies
              </h2>
              <p>
                <TagList tags={tags} />
              </p>
            </section>
          </div>
        ) : null}
        {project.related.length + project.posts.length > 0 ? <Related project={project} /> : null}
      </article>
      {'project' in next ? <NextProjectBox project={next.project} /> : <WhatsNextBox tab={next.whatsNext} />}
    </div>
  );
}
