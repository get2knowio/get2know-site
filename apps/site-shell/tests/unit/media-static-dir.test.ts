import path from 'path';

/**
 * These assertions guard a production incident, not a style preference.
 *
 * `staticDir` used to be resolved from the module's own location
 * (`import.meta.url`). That is right from source and wrong in the built server,
 * where this module is a bundled chunk under the server dist dir — so uploads
 * landed inside the build output on the container's writable layer instead of
 * `public/media`. The admin looked fine (it read back from the same wrong
 * directory), the site 404s on `/media/*`, and every uploaded image was thrown
 * away by the next redeploy.
 *
 * So: the deployment's `PAYLOAD_MEDIA_DIR` must win outright, and the fallback
 * must be anchored to the working directory rather than to wherever the bundler
 * happens to put this file.
 */
describe('Media upload staticDir', () => {
  const ORIGINAL = process.env.PAYLOAD_MEDIA_DIR;

  // The value is read at import time, so each case needs a fresh module registry.
  async function loadStaticDir(): Promise<string | undefined> {
    jest.resetModules();
    const { Media } = await import('@/collections/Media');
    return Media.upload && typeof Media.upload === 'object' ? Media.upload.staticDir : undefined;
  }

  afterEach(() => {
    if (ORIGINAL === undefined) {
      delete process.env.PAYLOAD_MEDIA_DIR;
    } else {
      process.env.PAYLOAD_MEDIA_DIR = ORIGINAL;
    }
  });

  it('uses PAYLOAD_MEDIA_DIR verbatim when it is set', async () => {
    process.env.PAYLOAD_MEDIA_DIR = '/app/apps/site-shell/public/media';
    await expect(loadStaticDir()).resolves.toBe('/app/apps/site-shell/public/media');
  });

  it('falls back to a cwd-relative public/media when the env var is absent', async () => {
    delete process.env.PAYLOAD_MEDIA_DIR;
    await expect(loadStaticDir()).resolves.toBe(path.resolve(process.cwd(), 'public/media'));
  });

  it('is absolute and never sits under the collections/ source dir', async () => {
    delete process.env.PAYLOAD_MEDIA_DIR;
    const staticDir = (await loadStaticDir()) as string;
    expect(path.isAbsolute(staticDir)).toBe(true);
    // `collections/../public/media` was the old, bundler-sensitive derivation.
    expect(staticDir).not.toContain(`${path.sep}collections${path.sep}`);
  });
});
