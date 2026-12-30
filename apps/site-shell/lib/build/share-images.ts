/**
 * Write the sharing pictures that the finished pages name (spec 019, FR-016).
 * Runs after unused images have been taken out of the export and before the
 * check, which knows these copies by the original's name.
 */
import { mkdirSync, readdirSync, readFileSync } from 'fs';
import path from 'path';

import sharp from 'sharp';

import { SHARE_IMAGE_DIR, type PostShareImage } from '../cms/share-image';

/** The shape that social sites crop to. */
export const SHARE_SIZE = { width: 1200, height: 630 };

/** The address is encoded, so none of its characters can end it early, in a tag or in a script's string. */
const REFERENCE = new RegExp(`/${SHARE_IMAGE_DIR}/([\\w.~%!*'()-]+)`, 'g');

/** Returns the names of the files written. `images` come from published posts only. */
export async function writeShareImages(
  outDir: string,
  mediaDir: string,
  images: readonly Pick<PostShareImage, 'from' | 'to'>[],
): Promise<string[]> {
  const pages = readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.html'));
  const wanted = new Set(
    pages.flatMap((page) =>
      [...readFileSync(path.join(outDir, page), 'utf8').matchAll(REFERENCE)].map(([, name = '']) => decodeURIComponent(name)),
    ),
  );
  for (const name of wanted) {
    const image = images.find(({ to }) => to === name);
    // No names: the log can be read by people the dashboard can't (spec 014, FR-021).
    if (!image) throw new Error('A page names a sharing picture that no published post has now. The next update will be right.');
    mkdirSync(path.join(outDir, SHARE_IMAGE_DIR), { recursive: true });
    await sharp(path.join(mediaDir, path.basename(image.from)))
      .resize({ ...SHARE_SIZE, fit: 'cover' })
      .flatten({ background: '#F7F6F1' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(path.join(outDir, SHARE_IMAGE_DIR, name));
  }
  return [...wanted];
}
