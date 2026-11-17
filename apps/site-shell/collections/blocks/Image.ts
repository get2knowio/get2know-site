import type { Block } from 'payload';

/**
 * In-body Image block (FR-015) — maps to the site's existing MDX <Image>.
 * References a Media upload so responsive sizes + blur-up are preserved.
 */
export const ImageBlock: Block = {
  slug: 'image',
  interfaceName: 'ImageBlock',
  fields: [
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'alt',
      type: 'text',
      admin: { description: 'Overrides the media alt text if set.' },
    },
    {
      name: 'caption',
      type: 'text',
    },
  ],
};
