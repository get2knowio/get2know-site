import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

import { revalidatePath } from 'next/cache';
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  GlobalAfterChangeHook,
  GlobalBeforeChangeHook,
  Payload,
  PayloadRequest,
} from 'payload';

import {
  createPublishPipeline,
  DEFAULT_BUILD_TIMEOUT_MS,
  DEFAULT_DEPLOY_TIMEOUT_MS,
  timeoutFromEnv,
  type PublishPipeline,
  type PublishStatus,
} from '../../lib/build/publish-pipeline';
import { readPublishedEntries } from '../../lib/site-update/content';
import { readReport } from '../../lib/site-update/report';
import {
  describeSite,
  dontShare,
  finished,
  isOwed,
  shareLater,
  started,
  takeShares,
  wanted,
  type SiteReport,
  type SiteState,
} from '../../lib/site-update/state';
import { createStateWriter, loadState } from '../../lib/site-update/store';
import { updatesAreOff } from '../../lib/site-update/switch';

const filename = fileURLToPath(import.meta.url);
const appRoot = path.resolve(path.dirname(filename), '..', '..');

/** Changes saved within this time of each other share one update. */
const START_DELAY_MS = 2_000;

/**
 * The one update runner of this server. Next bundles this module once for the
 * API routes and once for the admin pages, so it lives on `globalThis`: two
 * runners would build the site at the same time, on top of each other.
 */
interface SiteUpdater {
  pipeline: PublishPipeline;
  payload: Payload | null;
  resumed: boolean;
  write: (change: (state: SiteState) => SiteState) => Promise<SiteState>;
}

const UPDATER = Symbol.for('get2know.site-updater');

function createUpdater(): SiteUpdater {
  const write = createStateWriter();
  const updater: SiteUpdater = {
    payload: null,
    resumed: false,
    write: (change) => {
      if (!updater.payload) return Promise.reject(new Error('the CMS is not ready'));
      return write(updater.payload, change);
    },
    /*
     * All the watchdog/kill-escalation logic lives in
     * lib/build/publish-pipeline.ts (see #63); this only wires it to the real
     * process APIs, to Payload's hooks, and to the record in the database.
     */
    pipeline: createPublishPipeline({
      spawn: (command, args, options) => spawn(command, [...args], options),
      kill: (pid, signal) => process.kill(pid, signal),
      cwd: appRoot,
      env: process.env,
      buildTimeoutMs: timeoutFromEnv(process.env, 'PUBLISH_BUILD_TIMEOUT_MS', DEFAULT_BUILD_TIMEOUT_MS),
      deployTimeoutMs: timeoutFromEnv(process.env, 'PUBLISH_DEPLOY_TIMEOUT_MS', DEFAULT_DEPLOY_TIMEOUT_MS),
      startDelayMs: START_DELAY_MS,
      observer: {
        onWaiting: async () => {
          await updater.write((state) => wanted(state, new Date().toISOString()));
        },
        onStart: async () => {
          await updater.write((state) => started(state, new Date().toISOString()));
        },
        onFinish: async (last) => {
          const outcome =
            last.outcome === 'success' ? 'live' : last.outcome === 'stopped' ? 'stopped' : 'failed';
          const report = outcome === 'failed' ? null : readReport(appRoot);
          let posts: string[] = [];
          await updater.write((state) => {
            const done = finished(state, {
              outcome,
              step: last.step,
              ...(last.detail ? { detail: last.detail } : {}),
              at: new Date().toISOString(),
              report,
            });
            if (outcome !== 'live') return done;
            // Marked as shared before they are sent, so that nothing can make
            // the same post go out twice (FR-016).
            const shares = takeShares(done);
            posts = shares.posts;
            return shares.state;
          });
          for (const id of posts) await sharePost(id);
        },
      },
    }),
  };

  /** Tell the social workflow about a post that is now on the site. Best effort. */
  async function sharePost(id: string): Promise<void> {
    const url = process.env.N8N_PUBLISH_WEBHOOK_URL;
    if (!url || !updater.payload) return;
    try {
      const post = await updater.payload.findByID({ collection: 'posts', id, depth: 0 });
      if (post._status !== 'published' || post.promoteSocial === false) return;
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'posts', slug: post.slug, title: post.title }),
      });
    } catch (err) {
      console.error('[publish] social notify failed (non-blocking):', err);
    }
  }

  return updater;
}

const store = globalThis as unknown as Record<symbol, SiteUpdater | undefined>;
const updater: SiteUpdater = (store[UPDATER] ??= createUpdater());

/**
 * This server shows the site too, and keeps each post and project page it has
 * made. Without this it would go on showing the version from before the change.
 */
function refreshOwnPages(): void {
  try {
    revalidatePath('/', 'layout');
  } catch {
    // A script changed the entry, so there is no server to refresh.
  }
}

/** Current pipeline state, for the /api/publish-status endpoint (#63). */
export const getPublishStatus = (): PublishStatus => updater.pipeline.status();

/** Whether the live site matches the CMS, for the dashboard (FR-017). */
export async function getSiteReport(payload: Payload): Promise<SiteReport> {
  const [state, published] = await Promise.all([loadState(payload), readPublishedEntries(payload)]);
  return describeSite(state, published);
}

/** Ask for an update now: the dashboard's "Try again". False if updates are switched off. */
export function requestSiteUpdate(payload: Payload, reason: string): boolean {
  if (updatesAreOff()) return false;
  updater.payload = payload;
  updater.pipeline.request(reason);
  return true;
}

/** Pick up an update that a restart cut off (FR-015). Runs once, when the server starts. */
export async function resumeSiteUpdate(payload: Payload): Promise<void> {
  if (updatesAreOff() || updater.resumed) return;
  updater.resumed = true;
  updater.payload = payload;
  if (updater.pipeline.status().state === 'idle' && isOwed(await loadState(payload))) {
    updater.pipeline.request('an update was cut off by a restart');
  }
}

/** Note something about sharing. Never worth failing the author's save over. */
async function note(change: (state: SiteState) => SiteState): Promise<void> {
  try {
    await updater.write(change);
  } catch (err) {
    console.error('[publish] could not record a post to share:', err);
  }
}

type Status = { _status?: string | null };
const isPublished = (row: unknown): boolean => (row as Status | null | undefined)?._status === 'published';

/**
 * Whether an entry's public copy is live, read from its main row. The document
 * a hook is given isn't enough: Payload hands over the newest version, so a
 * draft saved over a live entry looks the same as taking it down (FR-012).
 */
export async function hasPublicCopy(
  req: PayloadRequest,
  collection: string,
  id: number | string,
): Promise<boolean> {
  const row = await req.payload.db.findOne({
    collection: collection as 'posts',
    req,
    where: { id: { equals: id } },
  });
  return isPublished(row);
}

const contextKey = (collection: string, id: number | string): string => `wasPublic:${collection}:${String(id)}`;

/** Remember, before a save, whether the entry was public. */
export const rememberPublicCopy: CollectionBeforeChangeHook = async ({ collection, data, originalDoc, req }) => {
  const id = (originalDoc as { id?: number | string } | undefined)?.id;
  if (id !== undefined) {
    req.context[contextKey(collection.slug, id)] = await hasPublicCopy(req, collection.slug, id);
  }
  return data;
};

/** What `rememberPublicCopy` saw, for the hooks that run after it. */
export const wasPublic = (req: PayloadRequest, collection: string, id: number | string | undefined): boolean =>
  id !== undefined && req.context[contextKey(collection, id)] === true;

/**
 * Update the site when an entry is published, changed while public, or taken
 * down. A draft changes nothing public, so it never starts an update.
 *
 * The static export is built and deployed to Amplify. A failed or stopped
 * update leaves the live site as it was, because Amplify swaps only after a
 * complete upload (SC-008). It all runs in the homelab, next to Postgres; AWS
 * is never asked to reach the CMS (FR-014 of spec 012).
 */
export const onPublish: CollectionAfterChangeHook = async ({ doc, collection, req }) => {
  refreshOwnPages();
  if (updatesAreOff()) return doc as Record<string, unknown>;

  const { id, slug, promoteSocial } = doc as {
    id: number | string;
    slug?: string;
    promoteSocial?: boolean;
  };
  const name = `${collection.slug}${slug ? `/${slug}` : ''}`;
  const before = wasPublic(req, collection.slug, id);
  const now = isPublished(doc) || (before && (await hasPublicCopy(req, collection.slug, id)));
  updater.payload = req.payload;

  if (isPublished(doc)) {
    if (!before && collection.slug === 'posts' && promoteSocial !== false) {
      await note((state) => shareLater(state, String(id)));
    }
    updater.pipeline.request(`${name} published`);
  } else if (before && !now) {
    if (collection.slug === 'posts') await note((state) => dontShare(state, String(id)));
    updater.pipeline.request(`${name} taken down`);
  }

  return doc as Record<string, unknown>;
};

/** Deleting something public takes it off the site too (FR-012). */
export const onDelete: CollectionAfterDeleteHook = async ({ doc, id, collection, req }) => {
  refreshOwnPages();
  if (updatesAreOff()) return;
  updater.payload = req.payload;
  if (collection.slug === 'posts') await note((state) => dontShare(state, String(id)));
  if (isPublished(doc)) updater.pipeline.request(`${collection.slug}/${String(id)} deleted`);
};

/** The same for a single item such as What's next or About. */
const globalIsPublic = async (req: PayloadRequest, slug: string): Promise<boolean> =>
  isPublished(await req.payload.db.findGlobal({ slug: slug, req }));

export const rememberPublicGlobal: GlobalBeforeChangeHook = async ({ data, global, req }) => {
  req.context[contextKey('globals', global.slug)] = await globalIsPublic(req, global.slug);
  return data as Record<string, unknown>;
};

export const onPublishGlobal: GlobalAfterChangeHook = async ({ doc, global, req }) => {
  refreshOwnPages();
  if (updatesAreOff()) return doc as Record<string, unknown>;
  updater.payload = req.payload;
  if (isPublished(doc)) updater.pipeline.request(`${global.slug} published`);
  else if (wasPublic(req, 'globals', global.slug) && !(await globalIsPublic(req, global.slug))) {
    updater.pipeline.request(`${global.slug} taken down`);
  }
  return doc as Record<string, unknown>;
};
