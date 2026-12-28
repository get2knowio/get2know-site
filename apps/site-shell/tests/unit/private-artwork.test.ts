import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

import { removePrivateArtwork } from '@/lib/build/private-artwork';
import { PRIVATE_ARTWORK_DIR } from '@/lib/cms/private-artwork.mjs';

/**
 * Artwork is stored under public/media so it survives updates, and the static
 * export copies that folder. This is what stops an unannounced project's logo
 * from reaching the public site (spec 013, FR-004).
 */
describe('removePrivateArtwork', () => {
  let out: string;

  beforeEach(() => {
    out = mkdtempSync(path.join(os.tmpdir(), 'artwork-'));
    mkdirSync(path.join(out, 'media'), { recursive: true });
    writeFileSync(path.join(out, 'media', 'hero-640x360.jpg'), 'photo');
  });

  afterEach(() => rmSync(out, { recursive: true, force: true }));

  it('removes every artwork file and leaves the images alone', () => {
    const artwork = path.join(out, 'media', PRIVATE_ARTWORK_DIR);
    mkdirSync(path.join(artwork, 'nested'), { recursive: true });
    writeFileSync(path.join(artwork, 'lantern-logo.svg'), '<svg/>');
    writeFileSync(path.join(artwork, 'nested', 'lantern.png'), 'png');

    expect(removePrivateArtwork(out)).toBe(2);
    expect(existsSync(artwork)).toBe(false);
    expect(existsSync(path.join(out, 'media', 'hero-640x360.jpg'))).toBe(true);
  });

  it('does nothing when there is no artwork', () => {
    expect(removePrivateArtwork(out)).toBe(0);
  });
});
