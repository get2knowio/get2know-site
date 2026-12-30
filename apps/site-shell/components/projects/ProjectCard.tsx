import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { ProjectLogo } from '@/components/ui/ArrowLink';
import { LifecycleBadge } from '@/components/ui/LifecycleBadge';
import { groundStyle } from '@/lib/design/project-palette';
import type { ProjectCard as Card } from '@/lib/projects/list';

import { KnowLine } from './KnowLine';

/**
 * A homepage project on the Projects page, in its own color (spec 018, FR-003).
 * The link is the project's name, stretched over the whole card.
 */
export function ProjectCard({ project }: { project: Card }) {
  const { name, href, logo, lifecycle, summary, phrase, ground, screenshot } = project;
  return (
    <article
      className={`site-project-card g2k-ground${screenshot ? ' site-project-card-split' : ''}`}
      style={groundStyle(ground)}
    >
      <div className="site-project-card__copy">
        <div className="site-project-card__top">
          <h3 className="site-project-card__name">
            <Link href={href} className="site-stretch">
              {logo ? <ProjectLogo logo={logo} /> : name}
            </Link>
          </h3>
          <LifecycleBadge lifecycle={lifecycle} />
        </div>
        <p className="body">{summary}</p>
        <div className="site-project-card__foot">
          {phrase ? <KnowLine phrase={phrase} className="site-project-card__know" /> : null}
          <ArrowRight aria-hidden="true" strokeWidth={1.5} />
        </div>
      </div>
      {screenshot ? (
        <div className="site-project-card__shot">
          {/* eslint-disable-next-line @next/next/no-img-element -- the sizes are made with the site */}
          <img {...screenshot} alt={screenshot.alt} sizes="(min-width: 1000px) 640px, 100vw" loading="lazy" decoding="async" />
        </div>
      ) : null}
    </article>
  );
}
