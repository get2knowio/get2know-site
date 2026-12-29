/**
 * Project detail component for full project view
 * @see /specs/010-projects-section/contracts/routes.md
 */

'use client';

import type { ReactNode } from 'react';

import { ButtonLink } from '@/components/ui/ButtonLink';
import { CoverImage } from '@/components/ui/CoverImage';
import { TagList } from '@/components/ui/TagList';
import { STATUS_LABELS } from '@/lib/projects/status';
import type { ProjectDetailModel } from '@/lib/projects/types';

interface ProjectDetailProps {
  project: ProjectDetailModel;
  onPrimaryClick?: () => void;
  children?: ReactNode; // The server-rendered description
}

function statusLabel(project: ProjectDetailModel): string | null {
  if (project.tier === 'side-quest') return 'From the Bench';
  return project.status ? STATUS_LABELS[project.status] : null;
}

export default function ProjectDetail({ project, onPrimaryClick, children }: ProjectDetailProps) {
  const { image, primaryLink, secondaryLinks } = project;
  const status = statusLabel(project);

  return (
    <article>
      <header className={image ? 'site-project__head site-project__head-split' : 'site-project__head'}>
        <div className="site-project__intro">
          {status ? <p className="g2k-tag meta">{status}</p> : null}
          <h1 className="display-xl">{project.name}</h1>
          <p className="lead muted">{project.summary}</p>
          {primaryLink || secondaryLinks.length > 0 ? (
            <div className="site-project__links">
              {primaryLink ? (
                <ButtonLink
                  href={primaryLink.url}
                  variant="primary"
                  {...(onPrimaryClick ? { onClick: onPrimaryClick } : {})}
                >
                  {primaryLink.label}
                </ButtonLink>
              ) : null}
              {secondaryLinks.map((link) => (
                <ButtonLink key={link.url} href={link.url}>
                  {link.label}
                </ButtonLink>
              ))}
            </div>
          ) : null}
        </div>
        {image ? (
          <CoverImage
            image={image}
            sizes="(max-width: 1000px) 100vw, 460px"
            className="site-project__image"
            priority
          />
        ) : null}
      </header>

      <div className="site-project__body">{children}</div>

      {project.tags.length > 0 ? (
        <section className="site-project__tags" aria-labelledby="technologies-heading">
          <h2 id="technologies-heading" className="heading">
            Technologies
          </h2>
          <p>
            <TagList tags={project.tags} />
          </p>
        </section>
      ) : null}
    </article>
  );
}
