import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import type { CollectionConfig } from 'payload';

import { publishedOrAuth } from './access/published';
import { CodeBlock } from './blocks/Code';
import { ProjectDiagramBlock } from './blocks/ProjectDiagram';
import {
  projectAnnouncingFields,
  projectFilingFields,
  projectLookFields,
  projectPageFields,
} from './fields/project-page';
import { slugField } from './fields/slug';
import { assistantsSaveDrafts, keepAnnouncedDate, ownerDeletes } from './hooks/owner-publishes';
import { onDelete, onPublish, rememberPublicCopy } from './hooks/publish';
import { tidyRelatedProjects } from './hooks/related-projects';
import { livePreviewUrl, previewButtonUrl } from './preview';

/**
 * Portfolio projects (US1). Mirrors lib/projects/schema.ts. `details` (the
 * markdown body today) imports into the rich-text `body`.
 *
 * Spec 013 adds the fields the redesign needs (./fields/project-page.ts). The
 * current site doesn't read those. It still reads `status`, `tier` and `hero`,
 * so they stay until the redesign has replaced its pages.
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
  hooks: {
    beforeOperation: [assistantsSaveDrafts],
    beforeValidate: [tidyRelatedProjects],
    beforeChange: [rememberPublicCopy, keepAnnouncedDate],
    afterChange: [onPublish],
    beforeDelete: [ownerDeletes],
    afterDelete: [onDelete],
  },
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
          label: 'Look',
          description: 'For the new design. Nothing here shows on the current site.',
          fields: projectLookFields,
        },
        {
          label: 'Page sections',
          description:
            'The sections of the new project page, above the write-up in Details. Nothing here shows on the current site.',
          fields: projectPageFields,
        },
        {
          label: 'Details',
          description: 'The longer write-up on the project page. In the new design it comes last.',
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
          label: 'Hero image (current site)',
          description:
            'Used by the current site only, on the project card and at the top of the project page. The new design uses the logo and picture under Look. Optional.',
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
      name: 'order',
      type: 'number',
      admin: {
        position: 'sidebar',
        description: 'Lower numbers come first, on the projects page and on the new homepage.',
      },
    },
    ...projectFilingFields,
    ...projectAnnouncingFields,
    {
      type: 'collapsible',
      label: 'Current site only',
      admin: { position: 'sidebar', initCollapsed: false },
      fields: [
        {
          name: 'status',
          type: 'select',
          // Distinct enum name: the drafts `_status` field would otherwise collide
          // with this `status` field on the default `enum_projects_status` name,
          // clobbering these option values in Postgres.
          enumName: 'enum_projects_project_status',
          label: 'Status on the current site',
          admin: { description: 'The badge on the current site. The new design uses Status above.' },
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
          admin: {
            description:
              'Current site only. Core projects are featured; side quests get the lighter From the Workbench treatment.',
          },
          options: [
            { label: 'Core', value: 'core' },
            { label: 'Side Quest', value: 'side-quest' },
          ],
        },
      ],
    },
  ],
};
