/**
 * Single source of truth for Next's build output directories.
 *
 * Imported by next.config.mjs (which sets `distDir`) and by
 * scripts/build-static.ts (which must know where the server's artifacts live in
 * order to stash them). Keeping the literals here stops the two from drifting —
 * a mismatch is not a cosmetic bug, it silently re-arms the publish landmine
 * described in next.config.mjs.
 *
 * `.mjs` so next.config.mjs can import it directly; Next loads its config before
 * any TS transform is available.
 */

/**
 * Where `next start` serves from. Deliberately NOT `.next`: Next 16's Turbopack
 * builder clears and rewrites `.next` on every build regardless of `distDir`,
 * so a static export running in the live container would otherwise destroy the
 * running server's build manifest mid-flight.
 */
export const SERVER_DIST_DIR = '.next-server';

/** Scratch dir for the static export; normalized to `out/` by build-static.ts. */
export const STATIC_DIST_DIR = '.next-static';

/** The distDir for a given build mode. */
export function distDirFor(isStaticExport) {
  return isStaticExport ? STATIC_DIST_DIR : SERVER_DIST_DIR;
}
