import path from 'path';

import { type CollectionConfig, ValidationError } from 'payload';

import { PRIVATE_ARTWORK_DIR } from '../lib/cms/private-artwork.mjs';
import { hasExternalReferences } from '../lib/cms/svg-external-references';

import {
  holdOriginalFile,
  recordOriginalSize,
  restoreOriginalFile,
} from './hooks/keep-original-file';

const mediaDir = process.env.PAYLOAD_MEDIA_DIR ?? path.resolve(process.cwd(), 'public/media');
const staticDir = path.join(mediaDir, PRIVATE_ARTWORK_DIR);

const MIME_TYPES: Record<string, readonly string[]> = {
  logo: ['image/svg+xml', 'image/png'],
  screenshot: ['image/png', 'image/webp'],
};

/**
 * Project logos and screenshots (spec 013, FR-017).
 *
 * Separate from Media, which turns every upload into JPEG: right for photos,
 * but it blurs interface text and drops transparency. Nothing here may set
 * `formatOptions`, `resizeOptions`, `imageSizes` or cropping, because files are
 * kept exactly as uploaded.
 *
 * Artwork can belong to a project that hasn't been announced, so unlike Media
 * it is readable only by someone signed in. See lib/cms/private-artwork.mjs for
 * where it is stored and what keeps it off the public site.
 */
export const Artwork: CollectionConfig = {
  slug: 'artwork',
  labels: { singular: 'Artwork', plural: 'Artwork' },
  admin: {
    group: 'Write',
    defaultColumns: ['filename', 'kind', 'alt', 'updatedAt'],
    listSearchableFields: ['filename', 'alt'],
    description:
      'Project logos and screenshots, kept exactly as you upload them. Photos go in Images. Not on the current site.',
  },
  access: { read: ({ req }) => Boolean(req.user) },
  disableDuplicate: true,
  upload: {
    staticDir,
    mimeTypes: ['image/svg+xml', 'image/png', 'image/webp'],
    crop: false,
    focalPoint: false,
    // Uploads only, so `holdOriginalFile` always sees the bytes.
    pasteURL: false,
    modifyResponseHeaders: ({ headers }) => {
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Cache-Control', 'private, no-cache');
      return headers;
    },
  },
  hooks: {
    beforeOperation: [holdOriginalFile],
    beforeValidate: [
      ({ data, req }) => {
        const file = req.file;
        if (file && data?.mimeType === 'image/svg+xml' && hasExternalReferences(file.data)) {
          throw new ValidationError(
            {
              collection: 'artwork',
              errors: [
                {
                  path: 'file',
                  message:
                    'This SVG links to something outside the file, such as a font, an image or a web address. Embed or remove it, save as UTF-8 and upload again.',
                },
              ],
            },
            req.t,
          );
        }
        return data;
      },
    ],
    beforeChange: [recordOriginalSize],
    afterChange: [restoreOriginalFile(staticDir)],
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'Logo', value: 'logo' },
        { label: 'Screenshot', value: 'screenshot' },
      ],
      validate: (value: unknown, { data }: { data: { mimeType?: string | null } }) => {
        const allowed = typeof value === 'string' ? MIME_TYPES[value] : undefined;
        if (!allowed) return 'Choose Logo or Screenshot.';
        if (data.mimeType && !allowed.includes(data.mimeType)) {
          return value === 'logo'
            ? 'A logo has to be an SVG or PNG file.'
            : 'A screenshot has to be a PNG or WebP file.';
        }
        return true;
      },
      admin: { description: 'A logo is SVG or PNG. A screenshot is PNG or WebP.' },
    },
    {
      name: 'alt',
      type: 'text',
      label: 'Description',
      validate: (value: unknown, { data }: { data: { kind?: string | null } }) =>
        data.kind !== 'screenshot' ||
        (typeof value === 'string' && value.trim() !== '') ||
        'Describe what the screenshot shows, for people who cannot see it.',
      admin: {
        placeholder: 'What the screenshot shows, for someone who cannot see it',
        description: 'Needed for a screenshot. A logo uses the name of the project instead.',
        condition: (data) => (data as { kind?: string }).kind !== 'logo',
      },
    },
  ],
};
