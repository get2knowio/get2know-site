/**
 * Single source of truth for the responsive variants Payload generates on
 * upload.
 *
 * `collections/Media.ts` feeds this list straight to `upload.imageSizes`, and
 * `lib/cms/media.ts` derives its resolution order from the same list, so the
 * frontend can never drift from what the CMS actually writes to disk. Kept
 * deliberately free of `payload`/`sharp` imports so a client bundle can import
 * it without dragging the CMS runtime along.
 */

export interface MediaImageSize {
  name: string;
  width: number;
}

/** The variants Payload renders for every upload (see collections/Media.ts). */
export const MEDIA_IMAGE_SIZES: MediaImageSize[] = [
  { name: 'thumbnail', width: 320 },
  { name: 'small', width: 640 },
  { name: 'medium', width: 1024 },
  { name: 'large', width: 1600 },
];

/**
 * Variant names widest-first — the order `resolveMedia` walks when picking the
 * image a bare `src` should point at.
 *
 * This is not simply "use `large`": sharp never upscales, so Payload only emits
 * a variant when the source is at least that wide. Every hero uploaded before
 * `large` existed (media 4, 5, 6) has `large: null`, and a 1200px-wide upload
 * would too. Resolution therefore walks large → medium → small → thumbnail and
 * only falls back to the full-size original when the upload produced no
 * variants at all.
 */
export const MEDIA_SIZE_PREFERENCE: readonly string[] = [...MEDIA_IMAGE_SIZES]
  .sort((a, b) => b.width - a.width)
  .map((size) => size.name);
