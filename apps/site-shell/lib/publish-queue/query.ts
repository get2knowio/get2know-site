/**
 * query.ts — the Payload half of the publish queue (see pending.ts for what
 * "pending" means and why the list view can't show it).
 */
import type { CollectionSlug, Payload, PayloadRequest } from 'payload';

import {
  classifyPending,
  summarizePending,
  type LatestDraftVersion,
  type MainDoc,
  type PendingItem,
  type PendingSummary,
} from './pending';

/**
 * Cap per collection. The queue is a working list, not an archive — if there
 * are more pending docs than this, the count is still right but the list is
 * truncated, and something has gone wrong upstream anyway.
 */
const MAX_PER_COLLECTION = 200;

/**
 * Collections that can be published: drafts enabled. Derived from the config
 * rather than hard-coded, so adding a fourth content collection needs no edit
 * here — and Users/Media, which have no drafts, are excluded automatically.
 */
export function draftEnabledCollections(payload: Payload): CollectionSlug[] {
  return Object.values(payload.collections)
    .filter((collection) => Boolean(collection.config.versions?.drafts))
    .map((collection) => collection.config.slug);
}

/** Every doc across the content collections with unpublished changes. */
export async function getPendingPublish(
  payload: Payload,
  req?: PayloadRequest,
): Promise<PendingSummary> {
  const collections = draftEnabledCollections(payload);
  const perCollection = await Promise.all(
    collections.map((collection) => pendingForCollection(payload, collection, req)),
  );
  return summarizePending(perCollection.flat());
}

async function pendingForCollection(
  payload: Payload,
  collection: CollectionSlug,
  req?: PayloadRequest,
): Promise<PendingItem[]> {
  // Candidates: the current working version of each doc, where that version is
  // a draft. Covers both never-published docs and live-but-edited ones.
  const versions = await payload.findVersions({
    collection,
    depth: 0,
    limit: MAX_PER_COLLECTION,
    pagination: false,
    sort: '-updatedAt',
    ...(req ? { req } : {}),
    where: {
      and: [{ latest: { equals: true } }, { 'version._status': { equals: 'draft' } }],
    },
  });

  const parentIds = versions.docs
    .map((doc) => (doc as unknown as LatestDraftVersion).parent)
    .filter((id): id is string | number => id !== null && id !== undefined);

  if (parentIds.length === 0) return [];

  // The main rows say whether each parent is live, and when it was published.
  const docs = await payload.find({
    collection,
    depth: 0,
    limit: parentIds.length,
    pagination: false,
    ...(req ? { req } : {}),
    where: { id: { in: parentIds } },
  });

  return classifyPending(
    collection,
    versions.docs as unknown as LatestDraftVersion[],
    docs.docs as unknown as MainDoc[],
  );
}

export interface PublishTarget {
  collection: string;
  id: string | number;
}

export interface PublishResult {
  published: PublishTarget[];
  failed: { collection: string; id: string | number; error: string }[];
}

/**
 * Publish the named docs.
 *
 * `data: { _status: 'published' }` alone is correct and deliberate: with drafts
 * enabled, updateByID resolves its base document through
 * getLatestCollectionVersion — the newest draft — and applies `data` on top. So
 * this publishes the draft's CONTENT, exactly as the admin's Publish button
 * does, rather than merely flipping a status on stale published data.
 *
 * Each publish fires the afterChange hook, but the publish pipeline coalesces
 * concurrent requests, so N docs cost one static build rather than N.
 */
export async function publishDocs(
  payload: Payload,
  targets: PublishTarget[],
  req?: PayloadRequest,
): Promise<PublishResult> {
  const result: PublishResult = { published: [], failed: [] };

  // Sequential on purpose: each publish writes and then triggers the pipeline.
  // Firing them in parallel buys nothing (the build coalesces anyway) and makes
  // a partial failure harder to report accurately.
  for (const target of targets) {
    try {
      await payload.update({
        // The slug arrives as a string from JSON; it is checked against the
        // live queue before reaching here, so it is a real collection.
        collection: target.collection as CollectionSlug,
        id: target.id,
        data: { _status: 'published' },
        draft: false,
        ...(req ? { req } : {}),
      });
      result.published.push(target);
    } catch (err) {
      result.failed.push({
        ...target,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return result;
}
