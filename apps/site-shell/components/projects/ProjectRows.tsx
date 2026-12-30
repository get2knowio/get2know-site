import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { LifecycleBadge } from '@/components/ui/LifecycleBadge';
import type { ProjectEntry } from '@/lib/projects/entry';

import { Swatch } from './ProjectMarks';

export interface ProjectRowsProps {
  projects: readonly (ProjectEntry & { note?: string })[];
  /** Under the name instead of beside it, for half the page's width. */
  isNarrow?: boolean;
}

/** Projects one to a row, each with a square of its color if it has one (spec 018, FR-013). */
export function ProjectRows({ projects, isNarrow = false }: ProjectRowsProps) {
  return (
    <ul className={`site-rows${isNarrow ? ' site-rows-narrow' : ''}`}>
      {projects.map(({ slug, href, name, summary, note, lifecycle, ground, hasColor, isDraft }) => (
        <li key={slug} className="site-row">
          <Link href={href} className="site-row__name heading site-stretch">
            <Swatch color={hasColor ? ground.ground : null} />
            {name}
          </Link>
          <p className="site-row__text body-sm muted">{note ?? summary}</p>
          <span className="site-row__badge">
            {isDraft ? <span className="g2k-badge g2k-badge-archived meta">Draft</span> : null}
            <LifecycleBadge lifecycle={lifecycle} />
          </span>
          <ArrowRight aria-hidden="true" strokeWidth={1.5} />
        </li>
      ))}
    </ul>
  );
}
