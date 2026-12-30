import type { ReactNode } from 'react';

import { ExternalMark } from '@/components/ui/ExternalMark';
import { LifecycleBadge, type Lifecycle } from '@/components/ui/LifecycleBadge';
import { formatDate } from '@/lib/format-date';
import type { ProjectFacts as Facts } from '@/lib/projects/page';

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="site-facts__row">
      <dt className="body-sm">{name}</dt>
      <dd className="body-sm">{children}</dd>
    </div>
  );
}

/** "At a glance": only what is known, and when GitHub was asked (spec 018, FR-023 to FR-025). */
export function ProjectFacts({ facts, lifecycle }: { facts: Facts; lifecycle: Lifecycle | null | undefined }) {
  const { repository, gitHub, runsOn } = facts;
  const release = gitHub?.release;
  return (
    <aside className="site-facts" aria-labelledby="facts">
      <div className="site-facts__head">
        <h2 id="facts" className="heading">
          At a glance
        </h2>
        {release || gitHub?.license ? (
          <p className="meta muted">Read from GitHub on {formatDate(gitHub.readAt)}</p>
        ) : null}
      </div>
      <dl>
        {repository ? (
          <Fact name="Repository">
            <a href={`https://github.com/${repository}`} rel="noopener">
              {repository}
              <ExternalMark />
            </a>
          </Fact>
        ) : null}
        {release ? (
          <Fact name="Latest release">
            <a href={release.url} rel="noopener">
              {release.name}
              <ExternalMark />
            </a>
            <span className="muted">
              {formatDate(release.date)}
              {release.isPreRelease ? ', pre-release' : ''}
            </span>
          </Fact>
        ) : null}
        {gitHub?.license ? <Fact name="License">{gitHub.license}</Fact> : null}
        {lifecycle ? (
          <Fact name="Status">
            <LifecycleBadge lifecycle={lifecycle} />
          </Fact>
        ) : null}
        {runsOn ? <Fact name="Runs on">{runsOn}</Fact> : null}
      </dl>
    </aside>
  );
}
