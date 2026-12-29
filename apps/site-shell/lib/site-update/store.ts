/** Reads and writes the site's state in the hidden `site-update` item (spec 014). */
import type { Payload } from 'payload';

import { parseState, type SiteState } from './state';

export async function loadState(payload: Payload): Promise<SiteState> {
  const row = await payload.findGlobal({ slug: 'site-update', depth: 0 });
  return parseState(row.state);
}

/**
 * Changes are applied one after another. Every writer runs in the CMS server's
 * one process, so a queue here is enough to keep them from overwriting each
 * other. They don't join the caller's transaction, on purpose: an update stays
 * owed even if the save that asked for it is slow to finish.
 */
export function createStateWriter(): (
  payload: Payload,
  change: (state: SiteState) => SiteState,
) => Promise<SiteState> {
  let last: Promise<unknown> = Promise.resolve();
  return (payload, change) => {
    const next = last.then(async () => {
      const before = await loadState(payload);
      const after = change(before);
      if (after !== before) {
        await payload.updateGlobal({
          slug: 'site-update',
          data: { state: after as unknown as Record<string, unknown> },
        });
      }
      return after;
    });
    last = next.catch(() => undefined);
    return next;
  };
}
