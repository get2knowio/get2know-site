/**
 * Write the logos and screenshots that the finished homepage uses (spec 017,
 * FR-015). Runs after `removePrivateArtwork` has emptied the export of
 * originals, so what is here afterwards was put here on purpose.
 *
 * `copies` comes from published homepage projects only. A copy the page doesn't
 * mention isn't written, and an address on the page without a copy stops the
 * build, because the live site is better as it was than with a hole in it.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'fs';
import path from 'path';

import sharp from 'sharp';

import { PUBLIC_ARTWORK_DIR, type ArtworkCopy } from '../cms/public-artwork';

/** A logo is shown 32px high. Three times that is sharp on any screen. */
const LOGO_HEIGHT = 96;

/** Interface text stays exact below this. A larger picture is compressed a little. */
const LOSSLESS_MAX_BYTES = 300 * 1024;

const REFERENCE = new RegExp(`/${PUBLIC_ARTWORK_DIR}/([\\w.~%/-]+)`, 'g');

/** Every `/artwork/…` path on a page, decoded. */
export function referencedArtwork(html: string): Set<string> {
  return new Set([...html.matchAll(REFERENCE)].map(([, found = '']) => decodeURIComponent(found)));
}

async function writeScreenshot(from: string, to: string, width: number): Promise<void> {
  const picture = sharp(from).resize({ width, withoutEnlargement: true });
  await picture.clone().webp({ lossless: true }).toFile(to);
  if (statSync(to).size > LOSSLESS_MAX_BYTES) await picture.webp({ quality: 90, smartSubsample: true }).toFile(to);
}

async function writeLogo(from: string, to: string): Promise<void> {
  if (path.extname(from).toLowerCase() !== '.png') copyFileSync(from, to);
  else await sharp(from).resize({ height: LOGO_HEIGHT, withoutEnlargement: true }).png().toFile(to);
}

/** Returns the paths written under `<outDir>/artwork`. */
export async function publishArtwork(
  outDir: string,
  artworkDir: string,
  copies: readonly ArtworkCopy[],
): Promise<string[]> {
  const wanted = referencedArtwork(readFileSync(path.join(outDir, 'index.html'), 'utf8'));
  const written = new Set<string>();
  for (const { from, to, width } of copies) {
    if (!wanted.has(to) || written.has(to)) continue;
    const source = path.join(artworkDir, path.basename(from));
    const target = path.join(outDir, PUBLIC_ARTWORK_DIR, to);
    mkdirSync(path.dirname(target), { recursive: true });
    await (width ? writeScreenshot(source, target, width) : writeLogo(source, target));
    written.add(to);
  }
  const missing = [...wanted].filter((to) => !existsSync(path.join(outDir, PUBLIC_ARTWORK_DIR, to)));
  if (missing.length > 0) {
    // No names: the log can be read by people the dashboard can't (spec 014, FR-021).
    throw new Error(
      `The homepage uses ${missing.length} artwork file(s) that no published project has now. ` +
        'Something was probably taken down during the build; the next update will be right.',
    );
  }
  return [...written];
}
