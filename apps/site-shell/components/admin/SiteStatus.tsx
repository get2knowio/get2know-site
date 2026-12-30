'use client';

import { Button } from '@payloadcms/ui/elements/Button';
import React from 'react';

import type { PublishStatusResponse } from '../../endpoints/publish-status';
import { editPath, relativeTime } from '../../lib/admin/format';
import type { Finding, FindingPlace } from '../../lib/site-update/types';

/**
 * Under the dashboard greeting: does the live site match the CMS, and if not,
 * what is it waiting for (spec 014, FR-017 to FR-019)? Before this, "is my post
 * live yet?" meant waiting and refreshing the public site, and a stuck build
 * looked exactly like an idle one (#63).
 *
 * Client-side fetch rather than a server read, so it can follow an update while
 * it runs without reloading the dashboard.
 */

type Tone = 'quiet' | 'busy' | 'bad' | 'good';

const POLL_MS = 15_000;
/** An update that was just asked for starts within a few seconds. */
const POLL_WAITING_MS = 3_000;

const STEP_WORDS: Record<string, string> = {
  'build:static': 'building the pages',
  'deploy-static': 'sending them out',
};
const stepWords = (step: string | null | undefined): string => (step && STEP_WORDS[step]) ?? 'working';

export function describeStatus(report: PublishStatusResponse): { tone: Tone; text: string } {
  const { site } = report;
  if (report.updatesOff) {
    return {
      tone: 'quiet',
      text: "Updates to the live site are switched off. What you publish shows on this server, and the live site stays as it is.",
    };
  }
  const minutes = report.runningForMs === null ? 0 : Math.round(report.runningForMs / 60_000);
  if (report.stalled) {
    return {
      tone: 'bad',
      text: `The site update looks stuck: it has been ${stepWords(report.step)} for ${minutes} minutes.`,
    };
  }
  if (report.state === 'running' || site.standing === 'running') {
    const queued = report.queued > 0 ? ' Another update follows with your newest changes.' : '';
    return {
      tone: 'busy',
      text: `Updating the site: ${stepWords(report.step)}, ${minutes < 1 ? 'just started' : `${minutes} min in`}.${queued}`,
    };
  }
  switch (site.standing) {
    case 'waiting':
      return { tone: 'busy', text: 'A site update is about to start.' };
    case 'stopped':
      return {
        tone: 'bad',
        text: `The last update was stopped ${relativeTime(site.lastRun?.finishedAt)}, before anything was sent. The live site hasn't changed.`,
      };
    case 'failed':
      return {
        tone: 'bad',
        text: `The last update failed ${relativeTime(site.lastRun?.finishedAt)} while ${stepWords(site.lastRun?.step)}. The live site hasn't changed.`,
      };
    case 'behind':
      return { tone: 'bad', text: 'The live site is out of date, and no update is on its way.' };
    case 'matches':
      return {
        tone: 'good',
        text: `The live site matches the CMS. It was last updated ${relativeTime(site.lastLiveAt)}.`,
      };
    default:
      return {
        tone: 'quiet',
        text: "The site hasn't been updated since this version of the CMS was installed, so it can't tell yet whether they match.",
      };
  }
}

const WHAT: Record<Finding['kind'], string> = {
  name: 'its name is on',
  address: 'its page address is on',
  repository: 'its GitHub repository is on',
  image: 'one of its images is on',
  'unpublished-page': 'it has',
};

const Place = ({ place }: { place: FindingPlace }) =>
  place.entry ? <a href={editPath(place.entry.collection, place.entry.id)}>{place.label}</a> : <>{place.label}</>;

const MAX_PLACES = 5;

const FindingRow = ({ finding }: { finding: Finding }) => {
  const shown = finding.places.slice(0, MAX_PLACES);
  const more = finding.places.length - shown.length;
  return (
    <li>
      {finding.entry ? (
        <a href={editPath(finding.entry.collection, finding.entry.id)}>{finding.title}</a>
      ) : (
        finding.title
      )}
      : {WHAT[finding.kind]}{' '}
      {shown.map((place, index) => (
        <React.Fragment key={place.label}>
          {index > 0 && (index === shown.length - 1 && more === 0 ? ' and ' : ', ')}
          <Place place={place} />
        </React.Fragment>
      ))}
      {more > 0 && ` and ${more} more`}.
    </li>
  );
};

export const SiteStatus = () => {
  const [report, setReport] = React.useState<PublishStatusResponse | null>(null);
  const [asked, setAsked] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = React.useRef(true);

  const load = React.useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    try {
      const res = await fetch('/api/publish-status', { credentials: 'include' });
      // 503 is the endpoint's "stalled" signal and still carries the report.
      if (!res.ok && res.status !== 503) return;
      const next = (await res.json()) as PublishStatusResponse;
      if (!mounted.current) return;
      setReport(next);
      setAsked(false);
      const { standing } = next.site;
      if (next.state === 'running' || standing === 'running' || standing === 'waiting') {
        timer.current = setTimeout(() => void load(), standing === 'waiting' ? POLL_WAITING_MS : POLL_MS);
      }
    } catch {
      // Status is a convenience; the dashboard works without it.
    }
  }, []);

  React.useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, [load]);

  const updateNow = async (): Promise<void> => {
    setAsked(true);
    try {
      await fetch('/api/publish-status', { method: 'POST', credentials: 'include' });
    } finally {
      timer.current = setTimeout(() => void load(), 500);
    }
  };

  if (!report) return null;
  const { tone, text } = describeStatus(report);
  if (report.updatesOff) {
    return (
      <>
        <p className="g2k-site-status g2k-site-status--quiet">{text}</p>
        <div className="g2k-site-notice g2k-site-notice--quiet">
          <p>
            <a href="/" rel="noopener noreferrer" target="_blank">
              Open this server&apos;s copy of the site
            </a>
            . It shows what is published here. To see a draft, open it and press Preview. When updates are switched on
            again, everything published here goes live.
          </p>
        </div>
      </>
    );
  }
  const { site } = report;
  const isIdle = report.state !== 'running' && !['running', 'waiting', 'matches'].includes(site.standing);
  const findings = site.standing === 'stopped' ? (site.lastRun?.findings ?? []) : [];
  const unread = site.lastRun?.unread ?? [];
  const hasName = findings.some((finding) => finding.kind === 'name');
  const isBad = tone === 'bad' || site.stillLive.length > 0;

  return (
    <>
      <p aria-live="polite" className={`g2k-site-status g2k-site-status--${tone}`}>
        {text}
      </p>
      {unread.length > 0 && (
        <div className="g2k-site-notice g2k-site-notice--quiet">
          <p>
            GitHub didn&apos;t answer for{' '}
            {unread.map((project, index) => (
              <React.Fragment key={project.id}>
                {index > 0 && (index === unread.length - 1 ? ' and ' : ', ')}
                <a href={editPath('projects', project.id)}>{project.title}</a>
              </React.Fragment>
            ))}
            , so {unread.length === 1 ? 'its page leaves' : 'their pages leave'} out the latest release and license. The
            next update asks again. If this keeps happening, check that the repository is public and its name is right.
          </p>
        </div>
      )}
      {(isIdle || site.stillLive.length > 0) && (
        <div className={`g2k-site-notice${isBad ? '' : ' g2k-site-notice--quiet'}`}>
          {findings.length > 0 && (
            <>
              <p>The finished site showed something that isn&apos;t public:</p>
              <ul>
                {findings.map((finding) => (
                  <FindingRow finding={finding} key={`${finding.kind}:${finding.entry?.id ?? finding.title}`} />
                ))}
              </ul>
              <p>
                {hasName
                  ? 'Take the name out of those pages, or open the project and tick "Its name may appear before it is announced". Then try again. Nothing else reaches the site until then.'
                  : 'Take it out of those pages, or publish the project to announce it. Then try again. Nothing else reaches the site until then.'}
              </p>
            </>
          )}
          {site.stillLive.length > 0 && (
            <p>
              Taken down here, but still on the live site until an update goes through:{' '}
              {site.stillLive.map((entry) => entry.title).join(', ')}.
            </p>
          )}
          {isIdle && (
            <div className="g2k-site-notice__actions">
              <Button buttonStyle="secondary" disabled={asked} onClick={() => void updateNow()} size="small">
                {asked ? 'Starting…' : site.standing === 'unknown' ? 'Update the site now' : 'Try again'}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
};
