import type { ProcessedImage } from '@/lib/mdx/types';
import type { Media } from '@/payload-types';

import { MEDIA_SIZE_PREFERENCE } from './image-sizes';

/**
 * Normalized image shape the frontend consumes, preserving the current
 * responsive + blur-up treatment (FR-017). `blurDataURL` feeds the existing
 * blur placeholder; `sizes` drive a responsive srcSet under static export.
 */
export interface ResolvedImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  blurDataURL: string | null;
  caption: string | null;
  srcSet: string;
}

type MediaRef = Media | number | string | null | undefined;

/** The per-size record Payload stores under `media.sizes.<name>`. */
interface MediaSize {
  url?: string | null;
  width?: number | null;
  height?: number | null;
  filename?: string | null;
}

/**
 * Media is uploaded to `public/media` (see collections/Media.ts `staticDir`),
 * so files are served statically at `/media/<filename>`. Payload stores an
 * absolute API URL (`{serverURL}/api/media/file/...`) which is server-only; the
 * static export must reference the public path instead, keyed off the filename.
 */
function staticUrl(filename: string | null | undefined, fallback: string | null | undefined): string {
  return filename ? `/media/${filename}` : (fallback ?? '');
}

function sizeRecords(media: Media): Record<string, MediaSize | undefined> {
  return media.sizes ?? {};
}

function buildSrcSet(media: Media): string {
  const sizes = media.sizes;
  if (!sizes) return '';
  const entries: string[] = [];
  const records = sizeRecords(media);
  for (const key of Object.keys(sizes)) {
    const size = records[key];
    if (size?.filename && size.width) {
      entries.push(`${staticUrl(size.filename, size.url)} ${size.width}w`);
    }
  }
  return entries.join(', ');
}

/**
 * The widest generated variant, or `null` when the upload produced none.
 *
 * `src` points here rather than at `ref.filename` so the static export never
 * has to ship the full-size original (issue #58): the originals are the bulk of
 * `out/media`, and `scripts/build-static.ts` prunes anything left unreferenced.
 *
 * A candidate needs `filename`, `width` AND `height` — the returned width/height
 * must describe the image `url` actually points at (the in-body <img> in
 * `components/ui/RichText.tsx` sets both attributes from them, so
 * a width borrowed from a different image would skew its intrinsic aspect
 * ratio). A variant missing either is skipped in favour of the next one down.
 */
function largestVariant(media: Media): MediaSize | null {
  const records = sizeRecords(media);
  for (const name of MEDIA_SIZE_PREFERENCE) {
    const size = records[name];
    if (size?.filename && size.width && size.height) return size;
  }
  return null;
}

/** Resolve a Media relationship (which may be an id when not populated) to an image. */
export function resolveMedia(ref: MediaRef): ResolvedImage | null {
  if (!ref || typeof ref !== 'object') return null;
  const variant = largestVariant(ref);
  return {
    url: variant ? staticUrl(variant.filename, variant.url) : staticUrl(ref.filename, ref.url),
    width: variant?.width ?? ref.width ?? 0,
    height: variant?.height ?? ref.height ?? 0,
    alt: ref.alt ?? '',
    blurDataURL: ref.blurDataURL ?? null,
    caption: ref.caption ?? null,
    srcSet: buildSrcSet(ref),
  };
}

/** A linked image in the shape that `CoverImage` draws. */
export function imageOf(ref: MediaRef): ProcessedImage | null {
  const media = resolveMedia(ref);
  if (!media?.url) return null;
  const { url: src, width, height, alt, blurDataURL, srcSet } = media;
  return { src, width, height, alt, ...(blurDataURL ? { blurDataURL } : {}), ...(srcSet ? { srcSet } : {}) };
}
