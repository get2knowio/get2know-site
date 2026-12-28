import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

import type { CollectionAfterChangeHook, GlobalAfterChangeHook } from 'payload';

import {
  createPublishPipeline,
  DEFAULT_BUILD_TIMEOUT_MS,
  DEFAULT_DEPLOY_TIMEOUT_MS,
  timeoutFromEnv,
  type PublishStatus,
} from '../../lib/build/publish-pipeline';

const filename = fileURLToPath(import.meta.url);
const appRoot = path.resolve(path.dirname(filename), '..', '..');

/**
 * The build+deploy runner. All the watchdog/kill-escalation logic lives in
 * lib/build/publish-pipeline.ts (see #63); this module only wires it to the
 * real process APIs and to Payload's afterChange hook.
 */
const pipeline = createPublishPipeline({
  spawn: (command, args, options) => spawn(command, [...args], options),
  kill: (pid, signal) => process.kill(pid, signal),
  cwd: appRoot,
  env: process.env,
  buildTimeoutMs: timeoutFromEnv(process.env, 'PUBLISH_BUILD_TIMEOUT_MS', DEFAULT_BUILD_TIMEOUT_MS),
  deployTimeoutMs: timeoutFromEnv(
    process.env,
    'PUBLISH_DEPLOY_TIMEOUT_MS',
    DEFAULT_DEPLOY_TIMEOUT_MS,
  ),
});

/** Current pipeline state, for the /api/publish-status endpoint (#63). */
export const getPublishStatus = (): PublishStatus => pipeline.status();

/** Social promotion (US5 / FR-010): decoupled, best-effort, never blocks publish. */
async function notifySocial(body: Record<string, unknown>): Promise<void> {
  const url = process.env.N8N_PUBLISH_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error('[publish] social notify failed (non-blocking):', err);
  }
}

/**
 * afterChange hook attached to content collections. Every write to published
 * content refreshes the static site; otherwise changes to an already-published
 * post would remain invisible until another draft→published transition.
 *
 * Site publish (US3 / FR-004): build the static export and deploy to Amplify.
 * Debounced so rapid publishes coalesce into one build. A failed build/deploy
 * leaves the live site on the prior version — Amplify swaps atomically only on
 * a successful ingest (SC-008). Runs server-side in the homelab, adjacent to
 * Postgres; AWS is never asked to reach the CMS (FR-014).
 */
export const onPublish: CollectionAfterChangeHook = ({ doc, previousDoc, collection }) => {
  // Bulk imports/seeds publish many docs at once; skip the build+deploy+social
  // side effects so a one-time migration doesn't trigger a build per record.
  if (process.env.DISABLE_PUBLISH_PIPELINE === '1') {
    return doc as Record<string, unknown>;
  }

  const nowPublished = (doc as { _status?: string })?._status === 'published';
  const wasPublished = (previousDoc as { _status?: string })?._status === 'published';

  if (nowPublished) {
    const slug = (doc as { slug?: string })?.slug;
    pipeline.request(`${collection.slug}${slug ? `/${slug}` : ''} published`);

    if (
      !wasPublished &&
      collection.slug === 'posts' &&
      (doc as { promoteSocial?: boolean })?.promoteSocial !== false
    ) {
      void notifySocial({
        type: collection.slug,
        slug,
        title: (doc as { title?: string })?.title,
      });
    }
  }

  return doc as Record<string, unknown>;
};

/**
 * The same rebuild for a single item such as What's next or About (spec 013,
 * FR-020): publishing one refreshes the site, saving a draft doesn't.
 */
export const onPublishGlobal: GlobalAfterChangeHook = ({ doc, global }) => {
  if (
    process.env.DISABLE_PUBLISH_PIPELINE !== '1' &&
    (doc as { _status?: string })?._status === 'published'
  ) {
    pipeline.request(`${global.slug} published`);
  }
  return doc as Record<string, unknown>;
};
