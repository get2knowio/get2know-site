import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import type { CollectionConfig } from 'payload';

import { publishedOrAuth } from './access/published';
import { CodeBlock } from './blocks/Code';
import { ProjectDiagramBlock } from './blocks/ProjectDiagram';
import { slugField } from './fields/slug';
import { onPublish } from './hooks/publish';
import { livePreviewUrl, previewButtonUrl } from './preview';

/**
 * Portfolio projects (US1). Mirrors lib/projects/schema.ts. `details` (the
 * markdown body today) imports into the rich-text `body`.
 */
export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Project', plural: 'Projects' },
  // The order the projects page uses, so the list matches the site.
  defaultSort: 'order',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'tier', 'order', '_status'],
    listSearchableFields: ['name', 'summary', 'slug'],
    group: 'Write',
    description:
      'Projects on get2know.io/projects, listed by Order (lowest first). Saving keeps a draft until you publish.',
    livePreview: { url: livePreviewUrl('projects') },
    preview: previewButtonUrl('projects'),
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: { afterChange: [onPublish] },
  // Layout only: unnamed tabs, rows and collapsibles are presentational in
  // Payload (no effect on the stored shape or the DB schema).
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          description: 'What appears on the project card.',
          fields: [
            { name: 'name', type: 'text', required: true },
            {
              name: 'summary',
              type: 'text',
              required: true,
              admin: {
                placeholder: 'One sentence: what it is and why it exists',
                description: 'The line under the name on the project card.',
              },
            },
            {
              name: 'tags',
              type: 'array',
              minRows: 1,
              labels: { singular: 'Tag', plural: 'Tags' },
              admin: {
                initCollapsed: true,
                components: {
                  RowLabel: {
                    path: '/components/admin/ArrayRowLabel',
                    exportName: 'ArrayRowLabel',
                    clientProps: { field: 'tag', fallback: 'Tag' },
                  },
                },
              },
              fields: [{ name: 'tag', type: 'text', required: true }],
            },
            {
              name: 'links',
              type: 'array',
              minRows: 1,
              labels: { singular: 'Link', plural: 'Links' },
              admin: {
                initCollapsed: true,
                description: 'Primary links render as buttons; secondary ones as plain links.',
                components: {
                  RowLabel: {
                    path: '/components/admin/ArrayRowLabel',
                    exportName: 'ArrayRowLabel',
                    clientProps: { field: 'label', fallback: 'Link' },
                  },
                },
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      required: true,
                      admin: { width: '30%', placeholder: 'GitHub' },
                    },
                    {
                      name: 'url',
                      type: 'text',
                      required: true,
                      label: 'URL',
                      admin: { width: '50%', placeholder: 'https://' },
                    },
                    {
                      name: 'type',
                      type: 'select',
                      defaultValue: 'secondary',
                      label: 'Style',
                      admin: { width: '20%' },
                      options: [
                        { label: 'Primary', value: 'primary' },
                        { label: 'Secondary', value: 'secondary' },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Details',
          description: 'The longer write-up on the project page.',
          fields: [
            {
              name: 'details',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  BlocksFeature({ blocks: [ProjectDiagramBlock, CodeBlock] }),
                ],
              }),
            },
          ],
        },
        {
          label: 'Hero image',
          description: 'Shown on the project card and at the top of the project page. Optional.',
          fields: [
            {
              name: 'hero',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  admin: {
                    description:
                      'Pick an uploaded image or drop a new one here. Its alt text is edited on the image itself.',
                  },
                },
                {
                  // Not read by the CMS renderer, which takes alt text from the
                  // Media doc (lib/cms/view-models.ts). Kept, folded away.
                  type: 'collapsible',
                  label: 'Imported from Markdown (not shown on the site)',
                  admin: { initCollapsed: true },
                  fields: [{ name: 'alt', type: 'text' }],
                },
              ],
            },
          ],
        },
      ],
    },
    slugField('name', 'projects'),
    {
      name: 'status',
      type: 'select',
      // Distinct enum name: the drafts `_status` field would otherwise collide
      // with this `status` field on the default `enum_projects_status` name,
      // clobbering these option values in Postgres.
      enumName: 'enum_projects_project_status',
      label: 'Project status',
      admin: { position: 'sidebar', description: 'The badge on the project card.' },
      options: [
        { label: 'Ready', value: 'ready' },
        { label: 'In Progress', value: 'in-progress' },
        { label: 'Coming Soon', value: 'coming-soon' },
      ],
    },
    {
      name: 'tier',
      type: 'select',
      defaultValue: 'core',
      admin: { position: 'sidebar', description: 'Core projects are featured; side quests get the lighter From the Workbench treatment.' },
      options: [
        { label: 'Core', value: 'core' },
        { label: 'Side Quest', value: 'side-quest' },
      ],
    },
    {
      name: 'order',
      type: 'number',
      admin: { position: 'sidebar', description: 'Lower numbers come first.' },
    },
  ],
};
