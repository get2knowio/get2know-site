/**
 * @jest-environment node
 */
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

import sharp from 'sharp';

import {
  findOversizedMedia,
  oversizedMediaMessage,
  recompressOversizedMedia,
} from '@/lib/build/prune-export-media';

/**
 * Pruning originals is not enough on its own. Payload used to derive a variant
 * in its source format, so a PNG-sourced hero left a 1.2 MB `medium` — a
 * variant, referenced by the HTML, so the prune cannot touch it. The publish
 * hook runs `build:static` unattended, so an assertion that always fires would
 * mean the site silently stops updating.
 *
 * Hence the in-place re-encode. Its contract is narrow and this file pins all of
 * it: only oversized files are touched, the filename and format never change, a
 * re-encode that isn't smaller is discarded, and anything still over the ceiling
 * afterwards still fails the build — with a message saying what was tried.
 *
 * Real images throughout, generated with sharp rather than mocked: the whole
 * question is what the encoder actually does to the bytes.
 */

let outDir: string;
let mediaDir: string;

/** Deterministic gradient + dither — compresses like a photo, not like a flat fill. */
function pixels(width: number, height: number, channels: 3 | 4): Buffer {
  const buffer = Buffer.alloc(width * height * channels);
  let seed = 42;
  for (let i = 0; i < width * height; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const noise = seed % 64;
    const x = i % width;
    const y = Math.floor(i / width);
    buffer[i * channels] = (x / width) * 200 + noise;
    buffer[i * channels + 1] = (y / height) * 200 + noise;
    buffer[i * channels + 2] = ((x + y) / (width + height)) * 200 + noise;
    // Half opaque, half translucent, so a flatten would be obvious.
    if (channels === 4) buffer[i * channels + 3] = x < width / 2 ? 255 : 128;
  }
  return buffer;
}

function raw(width: number, height: number, channels: 3 | 4) {
  return { raw: { width, height, channels } };
}

async function writePng(name: string, width: number, height: number, channels: 3 | 4): Promise<void> {
  const png = await sharp(pixels(width, height, channels), raw(width, height, channels))
    .png()
    .toBuffer();
  writeFileSync(path.join(mediaDir, name), png);
}

async function writeJpeg(name: string, quality: number, width = 600, height = 400): Promise<void> {
  const jpeg = await sharp(pixels(width, height, 3), raw(width, height, 3))
    .jpeg({ quality })
    .toBuffer();
  writeFileSync(path.join(mediaDir, name), jpeg);
}

function bytes(name: string): number {
  return readFileSync(path.join(mediaDir, name)).length;
}

beforeEach(() => {
  outDir = mkdtempSync(path.join(tmpdir(), 'recompress-export-media-'));
  mediaDir = path.join(outDir, 'media');
  mkdirSync(mediaDir, { recursive: true });
});

afterEach(() => {
  rmSync(outDir, { recursive: true, force: true });
});

describe('recompressOversizedMedia', () => {
  it('brings an oversized png under the limit', async () => {
    // ~244 KB truecolor; palette quantization takes it to ~70 KB.
    await writePng('hero-1024x572.png', 600, 400, 3);
    const before = bytes('hero-1024x572.png');
    const limit = 100_000;
    expect(before).toBeGreaterThan(limit);

    const result = await recompressOversizedMedia(outDir, limit);

    expect(result.attempts).toHaveLength(1);
    expect(result.attempts[0]).toMatchObject({ filename: 'hero-1024x572.png', applied: true });
    expect(bytes('hero-1024x572.png')).toBeLessThan(limit);
    expect(result.savedBytes).toBe(before - bytes('hero-1024x572.png'));
    // The whole point: nothing is left for the assertion to complain about.
    expect(findOversizedMedia(outDir, limit)).toEqual([]);
  }, 30_000);

  it('leaves files already under the limit byte-identical', async () => {
    await writePng('small-320x179.png', 120, 80, 3);
    await writeJpeg('small-320x179.jpg', 60, 120, 80);
    const untouched = {
      png: readFileSync(path.join(mediaDir, 'small-320x179.png')),
      jpg: readFileSync(path.join(mediaDir, 'small-320x179.jpg')),
    };

    const result = await recompressOversizedMedia(outDir, 500 * 1024);

    // Not merely "same size" — the exact same bytes Next emitted.
    expect(result.attempts).toEqual([]);
    expect(readFileSync(path.join(mediaDir, 'small-320x179.png')).equals(untouched.png)).toBe(true);
    expect(readFileSync(path.join(mediaDir, 'small-320x179.jpg')).equals(untouched.jpg)).toBe(true);
  }, 30_000);

  it('discards a re-encode that comes out larger', async () => {
    // Already squeezed at q20; re-encoding at q82 inflates it.
    await writeJpeg('crunchy-640x360.jpg', 20);
    const original = readFileSync(path.join(mediaDir, 'crunchy-640x360.jpg'));

    const result = await recompressOversizedMedia(outDir, 4_000);

    expect(result.attempts[0]).toMatchObject({ filename: 'crunchy-640x360.jpg', applied: false });
    expect(result.attempts[0]?.note).toContain('not smaller');
    expect(result.savedBytes).toBe(0);
    expect(readFileSync(path.join(mediaDir, 'crunchy-640x360.jpg')).equals(original)).toBe(true);
  }, 30_000);

  it('preserves filename, format and alpha', async () => {
    await writePng('alpha-1024x572.png', 400, 300, 4);
    await writeJpeg('photo-1600x893.jpg', 100);

    await recompressOversizedMedia(outDir, 100_000);

    // Same names — no reference in the exported HTML or the database moves.
    expect(readdirSync(mediaDir).sort()).toEqual(['alpha-1024x572.png', 'photo-1600x893.jpg']);

    const png = await sharp(path.join(mediaDir, 'alpha-1024x572.png')).metadata();
    expect(png.format).toBe('png');
    expect(png.hasAlpha).toBe(true);
    expect(png.width).toBe(400);
    expect(png.height).toBe(300);

    const jpeg = await sharp(path.join(mediaDir, 'photo-1600x893.jpg')).metadata();
    expect(jpeg.format).toBe('jpeg');
    expect(jpeg.width).toBe(600);
  }, 30_000);

  it('leaves no temp files behind', async () => {
    await writePng('hero-1024x572.png', 600, 400, 3);
    await recompressOversizedMedia(outDir, 100_000);
    expect(readdirSync(mediaDir).filter((name) => name.includes('.tmp'))).toEqual([]);
  }, 30_000);

  it('is a no-op when the export has no media directory', async () => {
    const empty = mkdtempSync(path.join(tmpdir(), 'recompress-empty-'));
    await expect(recompressOversizedMedia(empty)).resolves.toEqual({ attempts: [], savedBytes: 0 });
    rmSync(empty, { recursive: true, force: true });
  });
});

describe('the assertion after recompression', () => {
  it('still fails the build, and says what was already tried', async () => {
    await writePng('stubborn-1024x572.png', 600, 400, 3);
    const before = bytes('stubborn-1024x572.png');
    // A ceiling the re-encode cannot reach: ~70 KB out of ~244 KB in.
    const limit = 50_000;

    const result = await recompressOversizedMedia(outDir, limit);
    expect(result.attempts[0]?.applied).toBe(true);

    const oversized = findOversizedMedia(outDir, limit);
    expect(oversized).toHaveLength(1);
    expect(oversized[0]?.filename).toBe('stubborn-1024x572.png');
    expect(oversized[0]?.bytes).toBeLessThan(before);

    const message = oversizedMediaMessage(oversized, limit, result.attempts);
    expect(message).toContain('stubborn-1024x572.png');
    expect(message).toContain('recompressed from');
    expect(message).toContain('even after pruning originals and recompressing in place');
  }, 30_000);

  it('marks a file the recompression pass never saw as not recompressed', () => {
    const message = oversizedMediaMessage([{ filename: 'orphan.jpg', bytes: 900_000 }], 500 * 1024, []);
    expect(message).toContain('not recompressed');
  });
});
