'use client';

import React from 'react';

import type { PublishStatusReport } from '../../lib/build/publish-status';
import { relativeTime } from '../../lib/admin/format';

/**
 * One line under the dashboard greeting saying what the publish pipeline is
 * doing, from GET /api/publish-status (#63). Before this, "is my post live
 * yet?" meant waiting and refreshing the public site, and a stuck build looked
 * exactly like an idle one.
 *
 * Client-side fetch rather than a server read: the pipeline state lives in the
 * API route's module instance, which the admin page's server bundle does not
 * share. Polls only while a build is running.
 */

type Tone = 'quiet' | 'busy' | 'bad' | 'good';

const POLL_MS = 15_000;

function describe(report: PublishStatusReport): { tone: Tone; text: string } {
  const minutes = report.runningForMs === null ? 0 : Math.round(report.runningForMs / 60_000);
  if (report.stalled) {
    return {
      tone: 'bad',
      text: `Publishing looks stuck: ${report.step ?? 'the build'} has been running for ${minutes} minutes.`,
    };
  }
  if (report.state === 'running') {
    const queued = report.queued > 0 ? ` ${report.queued} more queued.` : '';
    return {
      tone: 'busy',
      text: `Publishing now (${report.step ?? 'working'}, ${minutes < 1 ? 'just started' : `${minutes} min in`}).${queued}`,
    };
  }
  if (report.lastRun && report.lastRun.outcome !== 'success') {
    return {
      tone: 'bad',
      text: `The last publish failed ${relativeTime(report.lastRun.finishedAt)} during ${report.lastRun.step}. Publishing again will retry it.`,
    };
  }
  if (report.lastSuccessAt) {
    return { tone: 'good', text: `The site was last updated ${relativeTime(report.lastSuccessAt)}.` };
  }
  return { tone: 'quiet', text: 'No publish has run since the CMS last restarted.' };
}

export const SiteStatus = () => {
  const [report, setReport] = React.useState<PublishStatusReport | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async (): Promise<void> => {
      try {
        const res = await fetch('/api/publish-status', { credentials: 'include' });
        // 503 is the endpoint's "stalled" signal and still carries the report.
        if (!res.ok && res.status !== 503) return;
        const next = (await res.json()) as PublishStatusReport;
        if (cancelled) return;
        setReport(next);
        if (next.state === 'running') timer = setTimeout(() => void load(), POLL_MS);
      } catch {
        // Status is a convenience; the dashboard works without it.
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!report) return null;
  const { tone, text } = describe(report);
  return (
    <p aria-live="polite" className={`g2k-site-status g2k-site-status--${tone}`}>
      {text}
    </p>
  );
};
