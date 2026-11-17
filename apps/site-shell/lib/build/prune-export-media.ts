/**
 * Post-export media hygiene for `scripts/build-static.ts` (issue #58).
 *
 * `output: 'export'` turns Next's Image Optimization off, and the site emits raw
 * `<img srcSet>` built from Payload's sharp-generated variants anyway, so Next
 * copies `public/media` into the export verbatim — every variant AND every
 * full-size original. The originals are the bulk of it (~26 MB total, a single
 * 2752×1536 hero at 3.6 MB against a 247 KB `large`).
 *
 * With `resolveMedia` now pointing `src` at the widest generated variant
 * (lib/cms/media.ts), nothing in the rendered HTML links the originals, so they
 * can be dropped from `out/` after the export.
 *
 * The pass runs in three ordered steps:
 *
 *   1. prune       — delete unreferenced full-size originals
 *   2. recompress  — re-encode whatever is STILL oversized, in place
 *   3. assert      — fail the build if anything is oversized even so
 *
 * Step 2 exists because pruning alone is not enough. Payload used to derive a
 * variant in its source format, so a PNG-sourced hero left a 1.2 MB `medium` —
 * a variant, referenced by the HTML, and therefore untouchable by step 1.
 * `collections/Media.ts` now encodes variants as JPEG, but only for FUTURE
 * uploads; media already on disk keeps its PNGs. Without step 2 the assertion
 * would fire on every build, and since `collections/hooks/publish.ts` runs this
 * script unattended, a build that always throws means the site silently stops
 * updating. Recompressing in place keeps the filename and extension byte-for-
 * byte identical, so no HTML/`srcSet` reference and nothing in the database has
 * to change.
 *
 * Lives here rather than inside build-static.ts so it is unit-testable: that
 * script stashes route trees and spawns `next build` at import time.
 */
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'fs';
import path from 'path';

import sharp from 'sharp';

/**
 * Ceiling for any single file left in `out/media`.
 *
 * 500 KB is the acceptance threshold from issue #58 — comfortably above the
 * ~250 KB a 1600px `large` variant weighs, and far below any untouched camera
 * original. It is a tripwire, not a budget: by the time it is evaluated the
 * prune and recompression steps have already had their turn, so it should never
 * fire. If it does, something upstream regressed and the build must fail loudly
 * rather than quietly add megabytes to every page.
 */
export const MAX_EXPORTED_MEDIA_BYTES = 500 * 1024;

/**
 * Payload names a generated variant `<original-basename>-<width>x<height>.<ext>`
 * — and the extension can differ from the original's (a PNG uploaded as
 * `hero-12.jpg` yields `hero-12-1024x572.png`), so the suffix is the only
 * reliable marker.
 */
const VARIANT_SUFFIX = /^(.+)-\d+x\d+$/;

/** Text artifacts in `out/` that can carry a `/media/...` reference. */
const TEXT_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.json',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
  '.txt',
  '.xml',
  '.rss',
  '.webmanifest',
]);

/** `/media/<filename>` as it appears in HTML `src`/`srcSet`, JSON, or CSS. */
const MEDIA_REFERENCE = /\/media\/([^"'`\s<>()\\,]+)/g;

export interface PruneResult {
  /** Basenames deleted from `out/media`. */
  removed: string[];
  removedBytes: number;
  /** Basenames left in place. */
  kept: string[];
  keptBytes: number;
  /** Set when nothing was deleted because the reference scan looked untrustworthy. */
  skipped?: string;
}

function stripExtension(filename: string): string {
  return filename.slice(0, filename.length - path.extname(filename).length);
}

function walkFiles(dir: string, onFile: (absolute: string) => void, skip?: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skip && path.resolve(absolute) === path.resolve(skip)) continue;
      walkFiles(absolute, onFile, skip);
    } else if (entry.isFile()) {
      onFile(absolute);
    }
  }
}

/**
 * Every `/media/<file>` referenced by the exported HTML/JSON/CSS/JS, as bare
 * filenames. Query strings, fragments and percent-encoding are normalized away
 * so the result can be compared against directory entries directly.
 */
export function collectReferencedMedia(outDir: string): Set<string> {
  const referenced = new Set<string>();
  const mediaDir = path.join(outDir, 'media');
  if (!existsSync(outDir)) return referenced;

  walkFiles(
    outDir,
    (absolute) => {
      if (!TEXT_EXTENSIONS.has(path.extname(absolute).toLowerCase())) return;
      const contents = readFileSync(absolute, 'utf8');
      for (const match of contents.matchAll(MEDIA_REFERENCE)) {
        const raw = match[1];
        if (!raw) continue;
        const cleaned = raw.split(/[?#]/)[0];
        if (!cleaned) continue;
        let decoded = cleaned;
        try {
          decoded = decodeURIComponent(cleaned);
        } catch {
          // Not valid percent-encoding — compare the literal instead.
        }
        // `/media/` is a flat directory; guard anyway so a nested path can't
        // register the wrong basename.
        referenced.add(path.posix.basename(decoded));
      }
    },
    // Skip the image files themselves: binary, and never a source of references.
    mediaDir,
  );

  return referenced;
}

/**
 * Basenames in `filenames` that are full-size originals — i.e. some other entry
 * is one of THEIR generated variants.
 *
 * Deriving it this way, rather than by pattern-matching a file's own name, is
 * what keeps `deacon_banner-1.jpg` (an original, deduplicated on upload) apart
 * from `deacon_banner-1024x576.jpg` (a variant of `deacon_banner.jpg`). Only the
 * former has variants of its own on disk.
 */
export function findOriginals(filenames: readonly string[]): Set<string> {
  const variantBases = new Set<string>();
  for (const name of filenames) {
    const base = VARIANT_SUFFIX.exec(stripExtension(name))?.[1];
    if (base) variantBases.add(base);
  }
  const originals = new Set<string>();
  for (const name of filenames) {
    if (variantBases.has(stripExtension(name))) originals.add(name);
  }
  return originals;
}

/**
 * Delete the full-size originals from `<outDir>/media`, keeping every variant.
 *
 * Two independent conditions must BOTH hold before a file is removed: it has
 * generated variants of its own (so it is an original, not a variant), and no
 * exported artifact references it. The reference check is the real safety net —
 * anything the HTML still points at survives regardless of how it is named, so a
 * misjudged filename can degrade the saving but cannot break the site.
 *
 * If the scan finds no `/media/` references at all the whole step is skipped:
 * that means the scan itself is broken (or the export is empty), and deleting on
 * the strength of a scan we don't trust is exactly how `out/` would ship
 * half-pruned. The caller's size assertion then still runs, so an export full of
 * untouched originals fails loudly rather than silently.
 */
export function pruneExportMediaOriginals(outDir: string): PruneResult | null {
  const mediaDir = path.join(outDir, 'media');
  if (!existsSync(mediaDir)) return null;

  const filenames = readdirSync(mediaDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
  if (filenames.length === 0) return null;

  const sizeOf = (name: string): number => statSync(path.join(mediaDir, name)).size;
  const referenced = collectReferencedMedia(outDir);

  if (referenced.size === 0) {
    return {
      removed: [],
      removedBytes: 0,
      kept: filenames,
      keptBytes: filenames.reduce((sum, name) => sum + sizeOf(name), 0),
      skipped: 'no /media/ references found in the export; refusing to prune',
    };
  }

  const originals = findOriginals(filenames);
  // Decide everything up front, then delete, so a mid-loop failure can't be
  // caused by the directory shifting under us.
  const doomed = filenames.filter((name) => originals.has(name) && !referenced.has(name));
  const removedBytes = doomed.reduce((sum, name) => sum + sizeOf(name), 0);

  for (const name of doomed) {
    rmSync(path.join(mediaDir, name), { force: true });
  }

  const kept = filenames.filter((name) => !doomed.includes(name));
  return {
    removed: doomed,
    removedBytes,
    kept,
    keptBytes: kept.reduce((sum, name) => sum + sizeOf(name), 0),
  };
}

/**
 * In-place re-encode settings, per format.
 *
 * Measured on the real `hero-1024x572.png` (1024×572, no alpha, 1 234 087 B):
 * palette quantization takes it to 226 118 B — an 82% cut, under the threshold,
 * and still a PNG under the same filename. Converting it to JPEG would be
 * smaller still (69 380 B) but would change the extension, which would mean
 * rewriting every `src`/`srcSet` in the export and the filenames Payload has in
 * the database. Not worth it: the point here is to get under the ceiling without
 * touching a single reference.
 *
 * `palette: true` quantizes to an indexed PNG; it preserves an alpha channel
 * (alpha is carried in the palette), so transparent images survive. Nothing
 * flattens, and nothing changes format.
 */
const PNG_REENCODE = { palette: true, quality: 80, effort: 10 } as const;
const JPEG_REENCODE = { quality: 82, mozjpeg: true } as const;

export interface RecompressAttempt {
  filename: string;
  /** Size on disk before the pass. */
  before: number;
  /** Size on disk after the pass — equal to `before` when nothing was written. */
  after: number;
  /** Whether the re-encoded buffer was actually smaller and got written. */
  applied: boolean;
  /** Why the file was left alone, when it was. */
  note?: string;
}

export interface RecompressResult {
  attempts: RecompressAttempt[];
  savedBytes: number;
}

/**
 * Re-encode the files in `<outDir>/media` that are STILL over `limit` after the
 * prune, in place, preserving filename and format.
 *
 * Deliberately narrow: files already under the ceiling are never opened, let
 * alone rewritten, so the overwhelming majority of the export stays byte-
 * identical to what Next emitted. A re-encode that comes out no smaller is
 * discarded rather than written back.
 *
 * Writes go to a sibling temp file and are then renamed over the target, so a
 * crash mid-encode leaves either the old file or the new one — never a truncated
 * image in a directory that is about to be deployed.
 */
export async function recompressOversizedMedia(
  outDir: string,
  limit: number = MAX_EXPORTED_MEDIA_BYTES,
): Promise<RecompressResult> {
  const mediaDir = path.join(outDir, 'media');
  const attempts: RecompressAttempt[] = [];
  if (!existsSync(mediaDir)) return { attempts, savedBytes: 0 };

  const oversized = findOversizedMedia(outDir, limit);
  let savedBytes = 0;

  for (const { filename, bytes } of oversized) {
    const target = path.join(mediaDir, filename);
    const temp = `${target}.recompress-${process.pid}.tmp`;
    try {
      const source = readFileSync(target);
      const format = (await sharp(source).metadata()).format;

      let encoded: Buffer;
      if (format === 'png') {
        encoded = await sharp(source).png(PNG_REENCODE).toBuffer();
      } else if (format === 'jpeg') {
        encoded = await sharp(source).jpeg(JPEG_REENCODE).toBuffer();
      } else {
        attempts.push({
          filename,
          before: bytes,
          after: bytes,
          applied: false,
          note: `no in-place re-encode defined for format "${format ?? 'unknown'}"`,
        });
        continue;
      }

      if (encoded.length >= bytes) {
        attempts.push({
          filename,
          before: bytes,
          after: bytes,
          applied: false,
          note: `re-encode was not smaller (${formatKb(encoded.length)}); kept the original bytes`,
        });
        continue;
      }

      writeFileSync(temp, encoded);
      renameSync(temp, target);
      savedBytes += bytes - encoded.length;
      attempts.push({ filename, before: bytes, after: encoded.length, applied: true });
    } catch (err) {
      rmSync(temp, { force: true });
      attempts.push({
        filename,
        before: bytes,
        after: statSync(target).size,
        applied: false,
        note: `re-encode failed: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  return { attempts, savedBytes };
}

export interface OversizedFile {
  filename: string;
  bytes: number;
}

/** File count and total bytes of `<outDir>/media`, for the build log. */
export function mediaDirTotals(outDir: string): { files: number; bytes: number } {
  const mediaDir = path.join(outDir, 'media');
  if (!existsSync(mediaDir)) return { files: 0, bytes: 0 };
  const entries = readdirSync(mediaDir, { withFileTypes: true }).filter((entry) => entry.isFile());
  return {
    files: entries.length,
    bytes: entries.reduce((sum, entry) => sum + statSync(path.join(mediaDir, entry.name)).size, 0),
  };
}

/** Files left in `<outDir>/media` above `limit`, largest first. */
export function findOversizedMedia(
  outDir: string,
  limit: number = MAX_EXPORTED_MEDIA_BYTES,
): OversizedFile[] {
  const mediaDir = path.join(outDir, 'media');
  if (!existsSync(mediaDir)) return [];
  return readdirSync(mediaDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => ({ filename: entry.name, bytes: statSync(path.join(mediaDir, entry.name)).size }))
    .filter((file) => file.bytes > limit)
    .sort((a, b) => b.bytes - a.bytes);
}

/** Human-readable KB, for build log lines and failure messages. */
export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(0)} KB`;
}

/**
 * The failure message for an export that still carries oversized media.
 *
 * `attempts` lets the message say what was already tried, so whoever reads the
 * unattended build log is not left guessing whether recompression ran: a file
 * listed as "3600 KB, already recompressed from 4100 KB" needs a different fix
 * from one that was never touched.
 */
export function oversizedMediaMessage(
  files: readonly OversizedFile[],
  limit: number = MAX_EXPORTED_MEDIA_BYTES,
  attempts: readonly RecompressAttempt[] = [],
): string {
  const byFilename = new Map(attempts.map((attempt) => [attempt.filename, attempt]));
  const lines = files.map((file) => {
    const attempt = byFilename.get(file.filename);
    if (!attempt) return `  ${file.filename} — ${formatKb(file.bytes)} (not recompressed)`;
    const outcome = attempt.applied
      ? `recompressed from ${formatKb(attempt.before)}`
      : `recompression declined: ${attempt.note ?? 'no reason recorded'}`;
    return `  ${file.filename} — ${formatKb(file.bytes)}, ${outcome}`;
  });
  return [
    `${files.length} file(s) in out/media exceed the ${formatKb(limit)} export limit`,
    'even after pruning originals and recompressing in place:',
    ...lines,
    'Re-upload the offending media (collections/Media.ts recompresses on upload),',
    'or check that resolveMedia is still pointing at a generated size variant.',
  ].join('\n');
}
