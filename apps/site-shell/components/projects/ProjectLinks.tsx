'use client';

import { ButtonLink } from '@/components/ui/ButtonLink';
import { trackProjectLinkClick } from '@/lib/projects/analytics';
import type { ProjectLink } from '@/lib/projects/page';

/** The project's links as buttons, the main one first. */
export function ProjectLinks({ slug, links }: { slug: string; links: ProjectLink[] }) {
  return (
    <div className="site-project__links">
      {links.map(({ label, url, isPrimary }) => (
        <ButtonLink
          key={`${label} ${url}`}
          href={url}
          variant={isPrimary ? 'primary' : 'secondary'}
          {...(isPrimary
            ? {
                onClick: () => {
                  trackProjectLinkClick(slug, label, url, 'primary');
                },
              }
            : {})}
        >
          {label}
        </ButtonLink>
      ))}
    </div>
  );
}
