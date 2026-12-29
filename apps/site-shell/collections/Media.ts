import path from 'path';

import type { CollectionConfig } from 'payload';
import sharp from 'sharp';

import { MEDIA_IMAGE_SIZES } from '../lib/cms/image-sizes';

import { refuseNestedFiles } from './hooks/plain-file-names';

/** Shared encode for the stored original and every derived variant (issue #58). */
const JPEG_ENCODE = { format: 'jpeg', options: { quality: 82, mozjpeg: true } } as const;

/**
 * Uploaded images referenced by posts, projects, and merch (FR-017).
 * Files live on homelab disk under public/media and are bundled into the
 * static export. `width`/`height` are stored automatically by Payload;
 * `blurDataURL` is generated on upload to preserve blur-up placeholders.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: {
    group: 'Write',
    defaultColumns: ['filename', 'alt', 'caption', 'updatedAt'],
    listSearchableFields: ['filename', 'alt', 'caption'],
    description:
      'Images for posts and projects. JPEG, PNG, WebP or AVIF; large photos are resized and compressed on upload.',
  },
  access: {
    // The list names and describes images of projects that haven't been
    // announced, so it needs a sign-in (spec 014, FR-004). The site doesn't use
    // it: pages read images through the Local API and serve them from /media.
    read: ({ req }) => Boolean(req.user),
  },
  upload: {
    /**
     * Where Payload actually WRITES uploads — deliberately not derived from this
     * module's own location (`import.meta.url`). That reads correctly from
     * source, where `collections/` has a sibling `public/media`, but in the
     * built server this module is a bundled chunk under the server dist dir, so
     * `../public/media` resolves *inside the build output*. Uploads then land on
     * the container's writable layer: the admin still finds them (it reads back
     * from the same wrong directory), the site 404s because Next serves
     * `/media/*` out of `public/media`, and the bytes are discarded by the next
     * redeploy.
     *
     * The env var LEADS because the deployed path has to match the media volume
     * mount byte for byte, and that is a deployment fact best STATED next to the
     * mount rather than inferred here: `PAYLOAD_MEDIA_DIR` sits beside
     * `media:/app/apps/site-shell/public/media` in `deploy/docker-compose.yml`
     * and beside `${HOLA_APP_DATA}/media:...` in the Hola package's
     * `compose.yaml`. Change one, change the other.
     *
     * The cwd-relative path is only a DEV fallback. It is not sufficient on its
     * own in the image: the entrypoint's working directory is not guaranteed to
     * be the app root, so `process.cwd()` cannot be trusted there.
     */
    staticDir: process.env.PAYLOAD_MEDIA_DIR ?? path.resolve(process.cwd(), 'public/media'),
    // Private artwork is stored in a folder below this one (spec 013).
    handlers: [refuseNestedFiles],
    /**
     * Raster formats only — deliberately narrower than `image/*`.
     *
     * `formatOptions` below normalizes every upload to JPEG, and an SVG is not
     * something you want normalized: sharp would rasterize a crisp vector logo
     * into a 2560px JPEG, permanently. Excluding it here is cheaper than making
     * the encode conditional, and nothing in the corpus is an SVG today. (It
     * also closes the stored-XSS surface that serving user-uploaded SVG from
     * our own origin would open.) A future vector asset wants its own
     * collection, not a per-mime exception in this one.
     */
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    /**
     * Recompress the stored ORIGINAL rather than filing it away untouched
     * (issue #58, item 2). A phone/camera JPEG arrives at quality ~95+ and
     * whatever pixel dimensions the sensor produced; at 2752×1536 that is 3.6 MB
     * for an image nothing ever displays above 1600px. Capping the long edge at
     * 2560 and re-encoding at q82 keeps a usable master to re-derive variants
     * from while cutting the stored bytes by roughly an order of magnitude.
     *
     * `withoutEnlargement` so a smaller upload is never upscaled, and `fit:
     * 'inside'` so the aspect ratio is preserved — variants are derived from
     * this file, so distorting it would distort everything downstream.
     *
     * The collection accepts `image/*`, so note the trade-off: normalizing to
     * JPEG flattens alpha. Every image here is a photographic hero or in-body
     * photo, where that is free; a transparent logo would need its own
     * collection (or a per-mime exception) rather than this one.
     *
     * This only affects FUTURE uploads. Payload applies `formatOptions` /
     * `resizeOptions` at write time, so media already on disk keeps its original
     * bytes; shrinking those needs a one-off re-upload pass over existing media.
     * Until that happens, the export leans on `resolveMedia` pointing at a
     * variant plus the prune step in `scripts/build-static.ts` to keep the
     * originals out of `out/`.
     */
    formatOptions: JPEG_ENCODE,
    resizeOptions: {
      width: 2560,
      height: 2560,
      fit: 'inside',
      withoutEnlargement: true,
    },
    /**
     * Same encode for the derived variants. Without it a variant inherits the
     * source format, which is how a PNG-sourced hero ends up with a 1.2 MB
     * `medium` — larger than the 500 KB ceiling `scripts/build-static.ts`
     * enforces on the export, and larger than the JPEG original it came from.
     */
    imageSizes: MEDIA_IMAGE_SIZES.map((size) => ({ ...size, formatOptions: JPEG_ENCODE })),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Alt text',
      admin: {
        placeholder: 'What the image shows, for someone who cannot see it',
        description: 'Required. Used wherever this image appears on the site.',
      },
    },
    {
      name: 'caption',
      type: 'text',
      admin: { description: 'Optional line shown under the image on the site. An image block in a post can override it.' },
    },
    {
      name: 'blurDataURL',
      type: 'text',
      admin: {
        readOnly: true,
        hidden: true,
        description: 'Generated blur-up placeholder (base64).',
      },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        const file = req.file;
        if (file?.data) {
          try {
            const tiny = await sharp(file.data)
              .resize(16, 16, { fit: 'inside' })
              .blur()
              .webp({ quality: 20 })
              .toBuffer();
            data.blurDataURL = `data:image/webp;base64,${tiny.toString('base64')}`;
          } catch {
            // Non-fatal: a missing blur placeholder degrades gracefully.
          }
        }
        return data;
      },
    ],
  },
};
