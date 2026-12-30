import type { Endpoint } from 'payload';

import { getPublishStatus, getSiteReport, requestSiteUpdate } from '../collections/hooks/publish';
import { summarizePublishStatus, type PublishStatusReport } from '../lib/build/publish-status';
import type { SiteReport } from '../lib/site-update/state';
import { updatesAreOff } from '../lib/site-update/switch';

/** What the dashboard reads: the runner's state, and how the site compares with the CMS. */
export type PublishStatusResponse = PublishStatusReport & {
  site: SiteReport;
  /** Nothing here reaches the live site (../lib/site-update/switch.ts). */
  updatesOff: boolean;
};

/**
 * GET /api/publish-status (#63) — is the publish pipeline healthy, and does the
 * live site match the CMS (spec 014, FR-017)?
 *
 * The 2.5-day outage was invisible: a wedged pipeline and "nobody published
 * lately" looked identical from outside the container, and telling them apart
 * meant SSH plus reading /proc. This endpoint makes the difference queryable —
 * `state`, how long the current run has been going, how many publishes are
 * coalesced behind it, and how the last one ended.
 *
 * Signed in only. It describes the build host, and what the check found can
 * name a project that hasn't been announced (FR-021).
 */
export const publishStatusEndpoint: Endpoint = {
  path: '/publish-status',
  method: 'get',
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const report = summarizePublishStatus(getPublishStatus(), Date.now());
    const body: PublishStatusResponse = { ...report, site: await getSiteReport(req.payload), updatesOff: updatesAreOff() };
    return Response.json(body, { status: report.stalled ? 503 : 200 });
  },
};

/** POST /api/publish-status — update the site now, after a stop or a failure. */
export const updateSiteEndpoint: Endpoint = {
  path: '/publish-status',
  method: 'post',
  handler: (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!requestSiteUpdate(req.payload, 'asked for on the dashboard')) {
      return Response.json({ error: 'Updates to the live site are switched off.' }, { status: 409 });
    }
    return Response.json({ requested: true }, { status: 202 });
  },
};
