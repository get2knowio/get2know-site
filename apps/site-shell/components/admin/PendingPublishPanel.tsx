'use client';

import { Button } from '@payloadcms/ui/elements/Button';
import React from 'react';

import { collectionNoun, editPath, relativeTime } from '../../lib/admin/format';
import type { PendingItem, PendingSummary } from '../../lib/publish-queue/pending';

/**
 * "Pending publish" panel on the admin dashboard (admin.components.beforeDashboard).
 *
 * Exists because the collection list views cannot show this: a doc that is live
 * but edited since still reads "Published" there, since the newer draft lives
 * only in `_versions`. That is precisely what editing through MCP produces, so
 * without this panel those edits are invisible until you open each doc.
 *
 * A client component fetching the endpoint, rather than a server component with
 * the data passed in: the same data then powers both this panel and Claude over
 * MCP from one source, and the list can refresh in place after publishing
 * without a dashboard reload.
 */

/** Nothing records whether a post was ever public, so its label doesn't say. */
const kindLabel = ({ kind, collection }: PendingItem): string => {
  if (kind === 'changed') return 'Edited since live';
  if (kind === 'withdrawn') return 'Taken down';
  return collection === 'projects' ? 'Never announced' : 'Not on the site';
};

const KindBadge = ({ item }: { item: PendingItem }) => (
  <span className={`g2k-state g2k-state--${item.kind}`}>{kindLabel(item)}</span>
);

export const PendingPublishPanel = () => {
  const [summary, setSummary] = React.useState<PendingSummary | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const key = (item: PendingItem): string => `${item.collection}:${String(item.id)}`;

  const load = React.useCallback(async () => {
    try {
      const res = await fetch('/api/pending-publish', { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSummary((await res.json()) as PendingSummary);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const publish = async (body: Record<string, unknown>): Promise<void> => {
    setBusy(true);
    try {
      const res = await fetch('/api/pending-publish', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = (await res.json()) as { failed?: { error: string }[] };
      if (result.failed?.length) {
        setError(`${result.failed.length} failed: ${result.failed[0]?.error ?? 'unknown'}`);
      } else {
        setError(null);
      }
      setSelected(new Set());
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  // Nothing pending is the normal state — say so quietly rather than
  // occupying the top of the dashboard with an empty box.
  if (!summary && !error) return null;
  if (summary && summary.counts.total === 0) {
    return (
      <p className="g2k-pending g2k-pending--clear">
        Nothing is waiting to be published.
      </p>
    );
  }

  return (
    <section aria-labelledby="g2k-pending-title" className="g2k-pending">
      <div className="g2k-pending__head">
        <div>
          <h2 className="g2k-pending__title" id="g2k-pending-title">
            Waiting to publish{summary ? ` (${summary.counts.total})` : ''}
          </h2>
          <p className="g2k-pending__hint">
            Saved in the CMS but not on get2know.io yet. Publish edits updates pages that are
            already live. Anything that isn&apos;t live goes out only when you tick it.
          </p>
        </div>
        {summary && summary.counts.changed > 0 && (
          <Button
            buttonStyle="primary"
            disabled={busy}
            onClick={() => void publish({ scope: 'changed' })}
            size="small"
          >
            {busy ? 'Publishing…' : `Publish edits (${summary.counts.changed})`}
          </Button>
        )}
      </div>

      {error && (
        <p className="g2k-pending__error" role="alert">
          Could not load or publish the queue ({error}). Reload the page to try again.
        </p>
      )}

      {summary && (
        <>
          <ul className="g2k-pending__list">
            {summary.items.map((item) => (
              <li key={key(item)}>
                {/* Only entries that aren't live are selectable: publishing one
                    reveals it, so it takes a deliberate tick. */}
                {item.kind !== 'changed' ? (
                  <input
                    aria-label={`Include ${item.title} in the next publish`}
                    checked={selected.has(key(item))}
                    onChange={(e) => {
                      const next = new Set(selected);
                      if (e.target.checked) next.add(key(item));
                      else next.delete(key(item));
                      setSelected(next);
                    }}
                    type="checkbox"
                  />
                ) : (
                  <span aria-hidden="true" className="g2k-pending__nocheck" />
                )}
                <a
                  className="g2k-pending__doc"
                  href={editPath(item.collection, item.id)}
                >
                  {item.title}
                </a>
                <KindBadge item={item} />
                <span className="g2k-pending__meta">
                  {collectionNoun(item.collection)}, edited {relativeTime(item.editedAt)}
                </span>
              </li>
            ))}
          </ul>

          {selected.size > 0 && (
            <div className="g2k-pending__footer">
              <Button
                buttonStyle="secondary"
                disabled={busy}
                onClick={() =>
                  void publish({
                    items: [...selected].map((k) => {
                      const [collection, ...rest] = k.split(':');
                      return { collection: collection ?? '', id: rest.join(':') };
                    }),
                  })
                }
                size="small"
              >
                {busy ? 'Publishing…' : `Publish ${selected.size} selected`}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
