/**
 * Keep project artwork out of the published site (spec 013, FR-004).
 *
 * No public page uses artwork yet, so none of it may leave the CMS: it can
 * belong to a project that hasn't been announced. The static export copies
 * `public/` verbatim, artwork folder included, so it is removed here. The
 * specs that put artwork on public pages will replace this with a rule that
 * copies out only what a published page uses.
 *
 * See lib/cms/private-artwork.mjs for why the folder is there at all.
 */
import { existsSync, readdirSync, rmSync } from 'fs';
import path from 'path';

import { PRIVATE_ARTWORK_DIR } from '../cms/private-artwork.mjs';

/** Remove the artwork folder from `<outDir>/media`. Returns the files dropped. */
export function removePrivateArtwork(outDir: string): number {
  const dir = path.join(outDir, 'media', PRIVATE_ARTWORK_DIR);
  if (!existsSync(dir)) return 0;

  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  ).length;
  rmSync(dir, { recursive: true, force: true });

  // Checked rather than trusted: publishing runs unattended, and a build that
  // fails leaves the live site as it was.
  if (existsSync(dir)) {
    throw new Error(`Private artwork is still in the export at ${dir}; refusing to publish it.`);
  }
  return files;
}
