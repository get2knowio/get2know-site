import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

import {
  MAX_EXPORTED_MEDIA_BYTES,
  collectReferencedMedia,
  findOversizedMedia,
  oversizedMediaMessage,
  pruneUnusedMedia,
} from '@/lib/build/prune-export-media';

/**
 * The static export copies public/media in verbatim — originals included — and
 * the originals are the bulk of it (issue #58). Pruning them is only safe if it
 * can tell an original from a variant, and the real directory has traps for
 * that: `deacon_banner-1.jpg` is an ORIGINAL (Payload deduplicated the name on
 * upload) while `deacon_banner-1024x576.jpg` is a VARIANT of `deacon_banner.jpg`,
 * and a PNG uploaded as `hero-12.jpg` yields `hero-12-1024x572.png` — a variant
 * whose extension differs from its original's.
 */

let outDir: string;

function media(...files: Array<[name: string, bytes: number]>): void {
  const mediaDir = path.join(outDir, 'media');
  mkdirSync(mediaDir, { recursive: true });
  for (const [name, bytes] of files) {
    writeFileSync(path.join(mediaDir, name), Buffer.alloc(bytes, 1));
  }
}

function html(relativePath: string, body: string): void {
  const absolute = path.join(outDir, relativePath);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, `<!doctype html><html><body>${body}</body></html>`);
}

function remaining(): string[] {
  return readdirSync(path.join(outDir, 'media')).sort();
}

beforeEach(() => {
  outDir = mkdtempSync(path.join(tmpdir(), 'prune-export-media-'));
});

afterEach(() => {
  rmSync(outDir, { recursive: true, force: true });
});

describe('collectReferencedMedia', () => {
  it('picks up src, srcSet and JSON references, ignoring query strings', () => {
    media(['a-320x180.jpg', 8], ['b-640x360.jpg', 8], ['c-640x360.jpg', 8]);
    html(
      'blog/post/index.html',
      '<img src="/media/a-320x180.jpg?v=2" srcset="/media/b-640x360.jpg 640w">',
    );
    writeFileSync(path.join(outDir, 'feed.json'), JSON.stringify({ img: '/media/c-640x360.jpg' }));

    expect([...collectReferencedMedia(outDir)].sort()).toEqual([
      'a-320x180.jpg',
      'b-640x360.jpg',
      'c-640x360.jpg',
    ]);
  });
});

describe('pruneUnusedMedia', () => {
  it('keeps only the images and sizes that a page references', () => {
    media(
      ['banner.jpg', 4000],
      ['banner-320x180.jpg', 100],
      ['banner-768x432.jpg', 200],
      ['banner-1024x576.jpg', 300],
      // Belongs to a draft: no page references it in any size.
      ['lantern.jpg', 4000],
      ['lantern-320x180.jpg', 100],
    );
    html(
      'index.html',
      '<img src="/media/banner-1024x576.jpg" srcset="/media/banner-320x180.jpg 320w, /media/banner-1024x576.jpg 1024w">',
    );

    const result = pruneUnusedMedia(outDir, true);

    expect(remaining()).toEqual(['banner-1024x576.jpg', 'banner-320x180.jpg']);
    expect(result?.removed.sort()).toEqual([
      'banner-768x432.jpg',
      'banner.jpg',
      'lantern-320x180.jpg',
      'lantern.jpg',
    ]);
    expect(result?.removedBytes).toBe(8300);
    expect(result?.keptBytes).toBe(400);
  });

  it('keeps an original that a page still references', () => {
    media(['hero.jpg', 4000], ['hero-320x179.jpg', 100]);
    html('index.html', '<img src="/media/hero.jpg"><img src="/media/hero-320x179.jpg">');

    expect(pruneUnusedMedia(outDir, true)?.removed).toEqual([]);
    expect(remaining()).toEqual(['hero-320x179.jpg', 'hero.jpg']);
  });

  it('recognizes names with spaces and parentheses, however the page spells them', () => {
    media(['team photo (1).jpg', 100], ['team photo (2).jpg', 100]);
    html('index.html', '<img src="/media/team%20photo%20(1).jpg">');

    pruneUnusedMedia(outDir, true);

    expect(remaining()).toEqual(['team photo (1).jpg']);
  });

  it('refuses to go on when published pages use images but none is referenced', () => {
    media(['hero.jpg', 4000], ['hero-320x179.jpg', 100]);
    html('index.html', '<p>no images here</p>');

    expect(() => pruneUnusedMedia(outDir, true)).toThrow('refusing to continue');
    expect(remaining()).toEqual(['hero-320x179.jpg', 'hero.jpg']);
  });

  it('removes everything when no published page uses an image', () => {
    media(['lantern.jpg', 4000]);
    html('index.html', '<p>no images here</p>');

    pruneUnusedMedia(outDir, false);

    expect(remaining()).toEqual([]);
  });

  it('is a no-op when the export has no media directory', () => {
    html('index.html', '<p>text only</p>');
    expect(pruneUnusedMedia(outDir, true)).toBeNull();
  });
});

describe('findOversizedMedia', () => {
  it('reports only files above the limit, largest first', () => {
    media(['big-1600x900.jpg', 900], ['bigger.jpg', 4000], ['small-320x180.jpg', 100]);

    expect(findOversizedMedia(outDir, 800)).toEqual([
      { filename: 'bigger.jpg', bytes: 4000 },
      { filename: 'big-1600x900.jpg', bytes: 900 },
    ]);
  });

  it('passes a pruned export at the real threshold', () => {
    media(['hero-1600x893.jpg', 247 * 1024]);
    expect(findOversizedMedia(outDir)).toEqual([]);
    expect(MAX_EXPORTED_MEDIA_BYTES).toBe(500 * 1024);
  });

  it('names the offending files and their sizes in the failure message', () => {
    const message = oversizedMediaMessage([{ filename: 'hero.jpg', bytes: 3_600_000 }]);
    expect(message).toContain('hero.jpg');
    expect(message).toContain('3516 KB');
    expect(message).toContain('500 KB');
  });

  it('is a no-op when the export has no media directory', () => {
    expect(existsSync(path.join(outDir, 'media'))).toBe(false);
    expect(findOversizedMedia(outDir)).toEqual([]);
  });
});
