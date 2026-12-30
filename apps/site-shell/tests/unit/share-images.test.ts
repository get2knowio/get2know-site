/** @jest-environment node */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

import sharp from 'sharp';

import { writeShareImages } from '@/lib/build/share-images';
import { postShareImage } from '@/lib/cms/share-image';

const image = { filename: 'the lamp.png', alt: 'A lamp' };

describe('a post’s sharing picture (spec 019, FR-016)', () => {
  let dir: string;
  beforeEach(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'share-'));
    mkdirSync(path.join(dir, 'out', 'blog'), { recursive: true });
    await sharp({ create: { width: 2000, height: 2000, channels: 3, background: '#c33' } })
      .png()
      .toFile(path.join(dir, image.filename));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const write = (html: string, images: { from: string; to: string }[]) => {
    writeFileSync(path.join(dir, 'out', 'blog', 'a.html'), html);
    return writeShareImages(path.join(dir, 'out'), dir, images);
  };

  it('is the post’s own picture, cut to the shape social sites show', async () => {
    const share = postShareImage({ hero: { image } } as never);
    expect(share).toMatchObject({ url: '/media/share/the%20lamp.png.jpg', alt: 'A lamp' });
    await write(`<meta property="og:image" content="https://example.org${share?.url ?? ''}"/><script>"{\\"content\\":\\"${share?.url ?? ''}\\"}"</script>`, [share!]);
    const { format, width, height } = await sharp(path.join(dir, 'out', 'media', 'share', 'the lamp.png.jpg')).metadata();
    expect([format, width, height]).toEqual(['jpeg', 1200, 630]);
  });

  it('isn’t made for a post without one, or when no page names it', async () => {
    expect(postShareImage({ hero: {} })).toBeNull();
    expect(await write('<p>Nothing</p>', [{ from: image.filename, to: 'the lamp.png.jpg' }])).toEqual([]);
  });

  it('stops the build when the post was taken down meanwhile, without naming it', async () => {
    await expect(write('<meta content="/media/share/gone.png.jpg"/>', [])).rejects.toThrow(/^A page names a sharing picture/);
  });
});
