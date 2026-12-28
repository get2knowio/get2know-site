/**
 * One-off: delete Media docs no longer referenced by any content.
 *
 * Re-running import-content re-uploads each hero (uploadMedia caches per-run
 * only), so a second run leaves the previous Media docs orphaned. Deleting via
 * the Local API rather than SQL so Payload removes the generated size files too.
 */
import { getPayload } from 'payload';

import config from '../payload.config';

const referenced = new Set<number>();

function walk(node: unknown): void {
  if (Array.isArray(node)) {
    node.forEach(walk);
    return;
  }
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    // Upload fields serialize as either the id or the populated doc.
    if (key === 'image' || key === 'heroImage' || key === 'portrait') {
      if (typeof value === 'number') referenced.add(value);
      else if (
        value &&
        typeof value === 'object' &&
        typeof (value as { id?: unknown }).id === 'number'
      ) {
        referenced.add((value as { id: number }).id);
      }
    }
    walk(value);
  }
}

const cms = await getPayload({ config });

for (const collection of ['posts', 'projects', 'merch'] as const) {
  const { docs } = await cms.find({
    collection,
    limit: 1000,
    pagination: false,
    depth: 0,
    draft: true,
  });
  walk(docs);
}

// The founder's portrait on the About page is a Media image too.
walk(await cms.findGlobal({ slug: 'about', depth: 0, draft: true }));

const { docs: media } = await cms.find({
  collection: 'media',
  limit: 1000,
  pagination: false,
  depth: 0,
});
const orphans = media.filter((m) => !referenced.has(m.id));

console.log(`referenced media: ${[...referenced].sort((a, b) => a - b).join(', ') || '(none)'}`);
console.log(`orphans: ${orphans.map((o) => `${o.id}:${o.filename}`).join(', ') || '(none)'}`);

if (process.env.APPLY === '1') {
  for (const o of orphans) {
    await cms.delete({ collection: 'media', id: o.id });
    console.log(`  - deleted media/${o.id} (${o.filename})`);
  }
} else {
  console.log('(dry run — set APPLY=1 to delete)');
}

process.exit(0);
