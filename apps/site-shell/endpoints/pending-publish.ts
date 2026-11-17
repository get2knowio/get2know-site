import type { Endpoint } from 'payload';

import {
  getPendingPublish,
  publishDocs,
  type PublishTarget,
} from '../lib/publish-queue/query';

/**
 * /api/pending-publish — what has unpublished changes, and publish it.
 *
 * Two audiences: the dashboard panel, and Claude over MCP. Since content gets
 * edited through MCP in the first place, being able to ASK "what's still
 * unpublished?" without opening the admin is half the point.
 *
 * Authenticated: this describes unpublished content, which is by definition not
 * public yet.
 */
export const pendingPublishEndpoint: Endpoint = {
  path: '/pending-publish',
  method: 'get',
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const summary = await getPendingPublish(req.payload, req);
    return Response.json(summary);
  },
};

/**
 * POST /api/pending-publish — publish some or all of the queue.
 *
 * Body is either `{ scope: 'changed' }` (everything already live but stale) or
 * `{ items: [{ collection, id }] }` for an explicit set.
 *
 * `scope: 'changed'` deliberately cannot reach a never-published doc. Catching
 * the live site up to edits you already made is a different act from putting an
 * unfinished draft on the public internet for the first time — the second one
 * should take a deliberate selection, not a convenience button.
 */
export const publishPendingEndpoint: Endpoint = {
  path: '/pending-publish',
  method: 'post',
  handler: async (req) => {
    if (!req.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: { scope?: string; items?: PublishTarget[] } = {};
    try {
      body = ((await req.json?.()) ?? {}) as typeof body;
    } catch {
      return Response.json({ error: 'Expected a JSON body' }, { status: 400 });
    }

    let targets: PublishTarget[];

    if (body.scope === 'changed') {
      const { items } = await getPendingPublish(req.payload, req);
      targets = items
        .filter((item) => item.kind === 'changed')
        .map(({ collection, id }) => ({ collection, id }));
    } else if (Array.isArray(body.items) && body.items.length > 0) {
      // Only ever publish something the queue actually lists. An id from a
      // stale panel (already published, or since deleted) should drop out here
      // rather than reach payload.update.
      const { items } = await getPendingPublish(req.payload, req);
      const pending = new Set(items.map((item) => `${item.collection}:${String(item.id)}`));
      targets = body.items.filter((target) =>
        pending.has(`${target.collection}:${String(target.id)}`),
      );
    } else {
      return Response.json(
        { error: "Provide either { scope: 'changed' } or a non-empty { items: [...] }" },
        { status: 400 },
      );
    }

    if (targets.length === 0) {
      return Response.json({ published: [], failed: [], note: 'Nothing pending to publish.' });
    }

    const result = await publishDocs(req.payload, targets, req);
    return Response.json(result, { status: result.failed.length > 0 ? 207 : 200 });
  },
};
