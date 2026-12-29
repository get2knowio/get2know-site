import type { CollectionConfig } from 'payload';

import { publishedOrAuth } from './access/published';
import { slugField } from './fields/slug';
import { onDelete, onPublish, rememberPublicCopy } from './hooks/publish';

/**
 * Merch products (US1). Display-only (no checkout). Mirrors lib/merch/schema.ts
 * (content/merch/products.json rows).
 */
export const Merch: CollectionConfig = {
  slug: 'merch',
  labels: { singular: 'Merch Item', plural: 'Merch' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'status', 'sortOrder', '_status'],
    group: 'Shop',
    description: 'Display-only merch listings. There is no checkout; status sets the badge.',
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: {
    beforeChange: [rememberPublicCopy],
    afterChange: [onPublish],
    afterDelete: [onDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    slugField('name'),
    { name: 'shortDescription', type: 'text', required: true, maxLength: 200 },
    { name: 'longDescription', type: 'textarea', required: true, maxLength: 2000 },
    { name: 'priceDisplay', type: 'text', required: true, maxLength: 50 },
    {
      name: 'heroImage',
      type: 'group',
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'alt', type: 'text', required: true },
      ],
    },
    {
      name: 'galleryImages',
      type: 'array',
      maxRows: 4,
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'alt', type: 'text', required: true },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      // Distinct enum name to avoid colliding with the drafts `_status` enum
      // (`enum_merch_status`), which would otherwise clobber these values.
      enumName: 'enum_merch_merch_status',
      options: [
        { label: 'Available', value: 'Available' },
        { label: 'Coming Soon', value: 'Coming Soon' },
        { label: 'Sold Out', value: 'Sold Out' },
      ],
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: { position: 'sidebar' },
    },
  ],
};
