/**
 * pending.ts — "what has unpublished changes?"
 *
 * The admin list view answers this only half way. A doc that was never
 * published shows `_status: draft` and is easy to spot; a doc that is LIVE but
 * has been edited since still shows "Published" in the list, because the main
 * table row holds the last published state and the newer draft lives only in
 * `_versions`. Editing through MCP produces exactly that second kind, which is
 * why changes go missing.
 *
 * The definition here is Payload's own, lifted from the check that drives the
 * editor's "changed" indicator (@payloadcms/next Document/getVersions.js): a
 * doc has unpublished changes when a version row exists with
 * `version._status = 'draft'` and `updatedAt` later than the published doc's.
 *
 * One query per collection finds the candidates — version rows flagged
 * `latest: true` whose status is draft. `latest` is the same marker Payload
 * uses internally to resolve the current working version
 * (versions/getLatestCollectionVersion.js), so this agrees with what the admin
 * shows and with what a publish would actually push live.
 */

/** How the doc got into the queue, which decides how safe it is to publish. */
export type PendingKind =
  /** Never announced, or a post that isn't public. Publishing puts it on the site. */
  | 'new'
  /** A project that was announced and then taken down (spec 014, FR-020). */
  | 'withdrawn'
  /** Already live, but edited since. Publishing just catches the site up. */
  | 'changed';

export interface PendingItem {
  collection: string;
  id: string | number;
  title: string;
  slug?: string;
  kind: PendingKind;
  /** When the pending draft was last touched. */
  editedAt: string;
  /** When the live version was published — absent for `new`. */
  publishedAt?: string;
}

/** Minimal shape of a `_versions` row, as returned by payload.findVersions. */
export interface LatestDraftVersion {
  parent: string | number;
  updatedAt: string;
  version: {
    _status?: string;
    title?: string;
    name?: string;
    slug?: string;
    announcedAt?: string | null;
  };
}

/** Minimal shape of a main collection row. */
export interface MainDoc {
  id: string | number;
  _status?: string;
  updatedAt?: string;
  title?: string;
  name?: string;
  slug?: string;
}

/** Posts use `title`, Projects and Merch use `name`. */
const titleOf = (source: { title?: string; name?: string }, id: string | number): string =>
  source.title ?? source.name ?? `Untitled (${String(id)})`;

/**
 * Decide which of a collection's latest-draft versions actually need
 * publishing, and label each. Pure so the edge cases below are testable
 * without a database.
 */
export function classifyPending(
  collection: string,
  latestDrafts: LatestDraftVersion[],
  mainDocs: MainDoc[],
): PendingItem[] {
  const byId = new Map(mainDocs.map((doc) => [String(doc.id), doc]));
  const items: PendingItem[] = [];

  for (const version of latestDrafts) {
    const doc = byId.get(String(version.parent));

    // The parent is gone (deleted, or filtered out by access control) — a
    // version with no document is not something anyone can publish.
    if (!doc) continue;

    if (doc._status !== 'published') {
      items.push({
        collection,
        id: doc.id,
        title: titleOf(version.version ?? doc, doc.id),
        ...(version.version?.slug ?? doc.slug ? { slug: version.version?.slug ?? doc.slug } : {}),
        kind: version.version?.announcedAt ? 'withdrawn' : 'new',
        editedAt: version.updatedAt,
      });
      continue;
    }

    // Published parent: only pending if the draft is genuinely NEWER than what
    // is live. This re-checks Payload's `updatedAt >` condition rather than
    // trusting the `latest` flag alone — a stale flag would otherwise report a
    // doc as changed when the live version already carries those edits.
    if (doc.updatedAt && version.updatedAt <= doc.updatedAt) continue;

    items.push({
      collection,
      id: doc.id,
      title: titleOf(version.version ?? doc, doc.id),
      ...(version.version?.slug ?? doc.slug ? { slug: version.version?.slug ?? doc.slug } : {}),
      kind: 'changed',
      editedAt: version.updatedAt,
      ...(doc.updatedAt ? { publishedAt: doc.updatedAt } : {}),
    });
  }

  return items;
}

/** Most recently edited first — that's the order you lost track in. */
export function sortPending(items: PendingItem[]): PendingItem[] {
  return [...items].sort((a, b) => b.editedAt.localeCompare(a.editedAt));
}

export interface PendingSummary {
  items: PendingItem[];
  counts: { total: number; changed: number; new: number; withdrawn: number };
}

export function summarizePending(items: PendingItem[]): PendingSummary {
  const sorted = sortPending(items);
  return {
    items: sorted,
    counts: {
      total: sorted.length,
      changed: sorted.filter((i) => i.kind === 'changed').length,
      new: sorted.filter((i) => i.kind === 'new').length,
      withdrawn: sorted.filter((i) => i.kind === 'withdrawn').length,
    },
  };
}
