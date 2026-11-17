import type { Endpoint } from 'payload';

import { getPublishStatus } from '../collections/hooks/publish';
import { summarizePublishStatus, type PublishStatusReport } from '../lib/build/publish-status';

/**
 * GET /api/publish-status (#63) — is the publish pipeline healthy?
 *
 * The 2.5-day outage was invisible: a wedged pipeline and "nobody published
 * lately" looked identical from outside the container, and telling them apart
 * meant SSH plus reading /proc. This endpoint makes the difference queryable —
 * `state`, how long the current run has been going, how many publishes are
 * coalesced behind it, and how the last one ended.
 *
 * Authenticated only. It leaks no content, but it does describe the build host,
 * and an unauthenticated caller has no business knowing.
 */
export const publishStatusEndpoint: Endpoint = {
  path: '/publish-status',
  method: 'get',
  handler: (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const report: PublishStatusReport = summarizePublishStatus(getPublishStatus(), Date.now());
    return Response.json(report, { status: report.stalled ? 503 : 200 });
  },
};
