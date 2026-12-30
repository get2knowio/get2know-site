/** @jest-environment node */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

import sharp from 'sharp';

import { publishArtwork } from '@/lib/build/public-artwork';

let root: string;
const out = (...parts: string[]) => path.join(root, 'out', ...parts);
const page = (html: string, name = 'index.html') => {
  mkdirSync(path.dirname(out(name)), { recursive: true });
  writeFileSync(out(name), html);
};
const COPIES = [
  { from: 'lantern logo.svg', to: 'lantern logo.svg' },
  { from: 'home.png', to: '720/home.png.webp', width: 720 },
];

beforeEach(async () => {
  root = mkdtempSync(path.join(os.tmpdir(), 'public-artwork-'));
  mkdirSync(out(), { recursive: true });
  writeFileSync(path.join(root, 'lantern logo.svg'), '<svg/>');
  const picture = sharp({ create: { width: 1000, height: 500, channels: 3, background: 'teal' } });
  await picture.png().toFile(path.join(root, 'home.png'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('publishArtwork', () => {
  it('writes what the site uses, in the sizes it uses', async () => {
    page('<img src="/artwork/lantern%20logo.svg"><img srcset="/artwork/720/home.png.webp 720w">');
    expect(await publishArtwork(out(), root, COPIES)).toEqual(['lantern logo.svg', '720/home.png.webp']);
    expect(readFileSync(out('artwork', 'lantern logo.svg'), 'utf8')).toBe('<svg/>');
    expect(await sharp(out('artwork/720/home.png.webp')).metadata()).toMatchObject({ format: 'webp', width: 720 });
  });

  it('finds what other pages use too, a share picture among them', async () => {
    page('<h1>Welcome</h1>');
    page('<meta content="https://www.example.org/artwork/share/home.png.jpg">', 'projects/lantern.html');
    const share = { from: 'home.png', to: 'share/home.png.jpg', isShareImage: true };
    expect(await publishArtwork(out(), root, [...COPIES, share])).toEqual(['share/home.png.jpg']);
    expect(await sharp(out('artwork/share/home.png.jpg')).metadata()).toMatchObject({
      format: 'jpeg',
      width: 1200,
      height: 630,
    });
  });

  it('writes nothing that no page mentions', async () => {
    page('<h1>Welcome</h1>');
    expect(await publishArtwork(out(), root, COPIES)).toEqual([]);
    expect(existsSync(out('artwork'))).toBe(false);
  });

  it('stops the build when the page uses a file that is no longer public, without naming it', async () => {
    page('<img src="/artwork/tidepool.svg">');
    await expect(publishArtwork(out(), root, COPIES)).rejects.toThrow(/1 artwork file/);
    await expect(publishArtwork(out(), root, COPIES)).rejects.not.toThrow(/tidepool/);
  });
});
