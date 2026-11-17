import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import type { CollectionConfig, Field } from 'payload';

import { toNoonUtc } from '../lib/cms/day-only-date';

import { publishedOrAuth } from './access/published';
import { CodeBlock } from './blocks/Code';
import { FlowDiagramBlock } from './blocks/FlowDiagram';
import { ImageBlock } from './blocks/Image';
import { PlaylistEmbedBlock } from './blocks/PlaylistEmbed';
import { slugField } from './fields/slug';
import { onPublish } from './hooks/publish';
import { livePreviewUrl, previewButtonUrl } from './preview';

/**
 * Hero group. Only `image` reaches the site: the CMS renderer takes alt text
 * and caption from the Media doc itself (lib/cms/media.ts), and `focalPoint`
 * is not read at all. The other three are copies made by the Markdown import,
 * kept for the record but folded away so nobody types alt text into a box the
 * site ignores.
 */
const heroField: Field = {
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
          'Pick an uploaded image or drop a new one here. Its alt text and caption are edited on the image itself.',
      },
    },
    {
      type: 'collapsible',
      label: 'Imported from Markdown (not shown on the site)',
      admin: {
        initCollapsed: true,
        description:
          'Copies of the original frontmatter. The site uses the alt text and caption saved on the image instead.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'alt', type: 'text', admin: { width: '50%' } },
            { name: 'caption', type: 'text', admin: { width: '50%' } },
          ],
        },
        { name: 'focalPoint', type: 'text' },
      ],
    },
  ],
};

/**
 * Blog posts (US1). Mirrors the existing MDX frontmatter + body. Body is
 * Lexical rich-text with the Image, PlaylistEmbed, Code and FlowDiagram blocks
 * registered (FR-015). Drafts + in-CMS preview via Payload versions
 * (FR-003/016).
 */
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Post', plural: 'Posts' },
  // Newest first, by the date readers see, not by row id.
  defaultSort: '-date',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'date', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'description', 'slug'],
    group: 'Write',
    description:
      'Blog posts at get2know.io/blog. Saving keeps a draft; nothing reaches the site until you publish.',
    livePreview: { url: livePreviewUrl('blog') },
    preview: previewButtonUrl('blog'),
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: { afterChange: [onPublish] },
  // Layout only: the unnamed tabs and the collapsible below are presentational
  // in Payload (no effect on the stored shape or the DB schema). Field names
  // and nesting are unchanged.
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Write',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              admin: { placeholder: 'A title worth clicking' },
            },
            {
              name: 'description',
              type: 'text',
              required: true,
              maxLength: 200,
              label: 'Summary',
              admin: {
                placeholder: 'One or two sentences for the blog index and link previews',
                description: 'Shown under the title on the blog index, in search results and social cards. Up to 200 characters.',
              },
            },
            {
              name: 'body',
              type: 'richText',
              required: true,
              editor: lexicalEditor({
                features: ({ defaultFeatures }) => [
                  ...defaultFeatures,
                  BlocksFeature({ blocks: [ImageBlock, PlaylistEmbedBlock, CodeBlock, FlowDiagramBlock] }),
                ],
              }),
              admin: {
                description: 'Type / for headings, lists, images, code, playlists and diagrams.',
              },
            },
          ],
        },
        {
          label: 'Hero image',
          description: 'The wide image at the top of the post and on its card in the blog index. Optional.',
          fields: [heroField],
        },
      ],
    },
    slugField('title', 'blog'),
    {
      name: 'date',
      type: 'date',
      required: true,
      // Day-only: store at noon UTC however the value arrived (picker, import,
      // REST, MCP), so the admin never shows the previous day. See toNoonUtc.
      hooks: { beforeValidate: [({ value }: { value?: unknown }) => toNoonUtc(value)] },
      label: 'Post date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'yyyy-MM-dd' },
        description: 'The date readers see. Posts are listed newest first by this date.',
      },
    },
    {
      name: 'promoteSocial',
      type: 'checkbox',
      defaultValue: true,
      label: 'Share on social when published',
      admin: {
        position: 'sidebar',
        description: 'Queues a social post the first time this goes live.',
      },
    },
  ],
};
