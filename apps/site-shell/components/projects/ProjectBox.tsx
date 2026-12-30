import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { ArrowLink, ProjectLogo } from '@/components/ui/ArrowLink';
import { LogoWordsOnGround } from '@/components/ui/Logo';
import { groundStyle } from '@/lib/design/project-palette';
import { spokenHeading, type BandTab } from '@/lib/home/band';
import type { ProjectEntry } from '@/lib/projects/entry';

import { KnowLine } from './KnowLine';

/** At the foot of a project's page: the next one, in its own color (spec 018, FR-021). */
export function NextProjectBox({ project }: { project: ProjectEntry }) {
  return (
    <section className="site-box site-box-link g2k-ground" style={groundStyle(project.ground)} aria-labelledby="next-project">
      <div className="site-box__copy">
        <h2 id="next-project" className="g2k-eyebrow eyebrow">
          Next project
        </h2>
        {project.phrase ? (
          <KnowLine phrase={project.phrase} className="site-box__know" />
        ) : (
          <p className="body">{project.summary}</p>
        )}
      </div>
      <Link className="site-box__link site-stretch" href={project.href}>
        {project.logo ? <ProjectLogo logo={project.logo} /> : project.name}
        <ArrowRight aria-hidden="true" strokeWidth={1.5} />
      </Link>
    </section>
  );
}

/** What's next, in the studio's ink. It ends the Projects page and the last project's page. */
export function WhatsNextBox({ tab }: { tab: BandTab }) {
  const { heading, line, link, ground } = tab;
  return (
    <section className="site-box g2k-ground" style={groundStyle(ground)} aria-labelledby="whats-next">
      <div className="site-box__copy">
        <h2 id="whats-next" className="site-box__know">
          <span className="sr-only">{spokenHeading(heading)}</span>
          <span aria-hidden="true">
            {heading.hasMark ? <LogoWordsOnGround /> : null} {heading.lead}
            {heading.words}
          </span>
        </h2>
        {line ? <p className="body">{line}</p> : null}
      </div>
      {link ? <ArrowLink link={link} className="site-box__link site-box__link-small" /> : null}
    </section>
  );
}
