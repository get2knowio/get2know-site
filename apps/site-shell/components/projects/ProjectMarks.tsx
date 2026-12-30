import Link from 'next/link';

import type { ProjectMark } from '@/lib/projects/entry';

export function Swatch({ color }: { color: string | null }) {
  return color ? <span className="site-swatch" style={{ background: color }} /> : null;
}

/** Links to projects, each with a square of its color if it has one (spec 019, FR-022). */
export function ProjectMarks({ projects, label }: { projects: readonly ProjectMark[]; label?: string }) {
  return (
    <ul className="site-marks" {...(label ? { 'aria-label': label } : {})}>
      {projects.map(({ slug, href, name, color, isDraft }) => (
        <li key={slug}>
          <Link href={href} className="site-mark label">
            <Swatch color={color} />
            {name}
          </Link>
          {isDraft ? <span className="g2k-badge g2k-badge-archived meta">Draft</span> : null}
        </li>
      ))}
    </ul>
  );
}
