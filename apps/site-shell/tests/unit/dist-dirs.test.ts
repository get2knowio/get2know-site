import { SERVER_DIST_DIR, STATIC_DIST_DIR, distDirFor } from '@/lib/build/dist-dirs.mjs';

/**
 * These assertions guard a production incident, not a style preference.
 *
 * The publish hook runs `build:static` inside the live serving container. Next
 * 16's Turbopack builder clears and rewrites `.next` on every build no matter
 * what `distDir` is set to, so if the server were ever served out of `.next`
 * again, publishing a post would wipe the running server's build manifest
 * mid-request: HTML would keep referencing chunk filenames that no longer exist,
 * every JS chunk would 500, and the site would render as a blank dark page.
 */
describe('build dist dirs', () => {
  it('never serves the server out of the Turbopack scratch dir', () => {
    expect(SERVER_DIST_DIR).not.toBe('.next');
    expect(distDirFor(false)).not.toBe('.next');
  });

  it('keeps the server and static builds in separate directories', () => {
    expect(SERVER_DIST_DIR).not.toBe(STATIC_DIST_DIR);
    expect(distDirFor(false)).not.toBe(distDirFor(true));
  });

  it('maps each build mode to its own dir', () => {
    expect(distDirFor(false)).toBe(SERVER_DIST_DIR);
    expect(distDirFor(true)).toBe(STATIC_DIST_DIR);
  });
});
