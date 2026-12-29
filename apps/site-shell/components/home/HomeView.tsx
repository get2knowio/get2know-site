/**
 * The homepage, shared by the published page and the CMS preview (spec 017).
 */
import { ButtonLink } from '@/components/ui/ButtonLink';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { Homepage } from '@/lib/cms/homepage';

import { LatestPosts } from './LatestPosts';
import { ProjectBand } from './ProjectBand';

const OPENING = ['Tools for builders.', 'Infra for independence.', 'Apps for everyday life.'];

export interface HomeViewProps extends Homepage {
  /** In a preview, the tab to open on. The band then stays there. */
  previewTab?: string;
}

export function HomeView({ tabs, posts, hasMoreProjects, previewTab }: HomeViewProps) {
  const isPreview = previewTab !== undefined;
  return (
    <div className="site-page" {...(isPreview ? { 'data-preview': '' } : {})}>
      <div className="g2k-container">
        <SectionHeading
          as="h1"
          eyebrow="An independent technology studio"
          title={OPENING.map((line) => (
            <span key={line} className="site-hero__line">
              {line}{' '}
            </span>
          ))}
        />
      </div>
      <ProjectBand tabs={tabs} {...(isPreview ? { startOn: previewTab, staysPut: true } : {})} />
      <div className="g2k-container">
        {hasMoreProjects ? (
          <p className="site-band__more">
            <ButtonLink href="/projects" variant="quiet" arrow>
              See all projects
            </ButtonLink>
          </p>
        ) : null}
        <LatestPosts posts={posts} />
      </div>
    </div>
  );
}
