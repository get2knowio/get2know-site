import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

import {
  MAX_EXPORTED_MEDIA_BYTES,
  collectReferencedMedia,
  findOriginals,
  findOversizedMedia,
  oversizedMediaMessage,
  pruneExportMediaOriginals,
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

describe('findOriginals', () => {
  it('classifies by whether a file has variants of its own, not by its name', () => {
    const originals = findOriginals([
      'deacon_banner.jpg',
      'deacon_banner-320x180.jpg',
      'deacon_banner-1024x576.jpg',
      'deacon_banner-1.jpg',
      'deacon_banner-1-320x180.jpg',
      'hero-12.jpg',
      'hero-12-1024x572.png',
      'orphan.jpg',
    ]);

    expect([...originals].sort()).toEqual(['deacon_banner-1.jpg', 'deacon_banner.jpg', 'hero-12.jpg']);
    // A variant is never mistaken for an original, however WxH-shaped its name.
    expect(originals.has('deacon_banner-1024x576.jpg')).toBe(false);
    expect(originals.has('deacon_banner-1-320x180.jpg')).toBe(false);
    // Nor is a file that simply has no variants.
    expect(originals.has('orphan.jpg')).toBe(false);
  });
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

describe('pruneExportMediaOriginals', () => {
  it('deletes unreferenced originals and keeps every variant', () => {
    media(
      ['deacon_banner.jpg', 4000],
      ['deacon_banner-320x180.jpg', 100],
      ['deacon_banner-1024x576.jpg', 400],
      ['deacon_banner-1.jpg', 4000],
      ['deacon_banner-1-320x180.jpg', 100],
      ['hero-12.jpg', 4000],
      ['hero-12-1024x572.png', 500],
    );
    html(
      'index.html',
      [
        '<img src="/media/deacon_banner-1024x576.jpg" srcset="/media/deacon_banner-320x180.jpg 320w">',
        '<img src="/media/deacon_banner-1-320x180.jpg">',
        '<img src="/media/hero-12-1024x572.png">',
      ].join(''),
    );

    const result = pruneExportMediaOriginals(outDir);

    expect(result?.skipped).toBeUndefined();
    expect(result?.removed.sort()).toEqual(['deacon_banner-1.jpg', 'deacon_banner.jpg', 'hero-12.jpg']);
    expect(result?.removedBytes).toBe(12000);
    expect(remaining()).toEqual([
      'deacon_banner-1-320x180.jpg',
      'deacon_banner-1024x576.jpg',
      'deacon_banner-320x180.jpg',
      'hero-12-1024x572.png',
    ]);
    expect(result?.keptBytes).toBe(1100);
  });

  it('never deletes a file the export still references, even an original', () => {
    media(['hero.jpg', 4000], ['hero-320x179.jpg', 100]);
    // No `large`/`medium` was ever generated, so resolveMedia fell back to the
    // original — which therefore has to survive the prune.
    html('index.html', '<img src="/media/hero.jpg" srcset="/media/hero-320x179.jpg 320w">');

    const result = pruneExportMediaOriginals(outDir);

    expect(result?.removed).toEqual([]);
    expect(remaining()).toEqual(['hero-320x179.jpg', 'hero.jpg']);
  });

  it('refuses to prune when the reference scan turns up nothing', () => {
    media(['hero.jpg', 4000], ['hero-320x179.jpg', 100]);
    html('index.html', '<p>no images here</p>');

    const result = pruneExportMediaOriginals(outDir);

    expect(result?.skipped).toContain('refusing to prune');
    expect(result?.removed).toEqual([]);
    expect(remaining()).toEqual(['hero-320x179.jpg', 'hero.jpg']);
  });

  it('is a no-op when the export has no media directory', () => {
    html('index.html', '<p>text only</p>');
    expect(pruneExportMediaOriginals(outDir)).toBeNull();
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
