import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical';
import type { CollectionConfig, Field } from 'payload';
import { select } from 'payload/shared';

import { toNoonUtc } from '../lib/cms/day-only-date';

import { publishedOrAuth } from './access/published';
import { CodeBlock } from './blocks/Code';
import { FlowDiagramBlock } from './blocks/FlowDiagram';
import { ImageBlock } from './blocks/Image';
import { PlaylistEmbedBlock } from './blocks/PlaylistEmbed';
import { slugField } from './fields/slug';
import { onDelete, onPublish, rememberPublicCopy } from './hooks/publish';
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

/** The blog's fixed topics (spec 013, FR-018). The new blog filter depends on them. */
const TOPICS = [
  { label: 'Agentic engineering', value: 'agentic-engineering' },
  { label: 'Trust by design', value: 'trust-by-design' },
  { label: 'Building platforms', value: 'building-platforms' },
  { label: 'Applied intelligence', value: 'applied-intelligence' },
];
const MAX_TOPICS = 3;

/**
 * Blog posts (US1). Mirrors the existing MDX frontmatter + body. Body is
 * Lexical rich-text with the Image, PlaylistEmbed, Code and FlowDiagram blocks
 * registered (FR-015). Drafts + in-CMS preview via Payload versions
 * (FR-003/016). `topics` and `projects` are for the redesign (spec 013); the
 * current site doesn't read them.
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
  hooks: {
    beforeChange: [rememberPublicCopy],
    afterChange: [onPublish],
    afterDelete: [onDelete],
  },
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
      name: 'topics',
      type: 'select',
      hasMany: true,
      options: TOPICS,
      validate: (value, options) =>
        Array.isArray(value) && value.length > MAX_TOPICS
          ? `Pick up to ${MAX_TOPICS} topics.`
          : select(value, options),
      admin: {
        position: 'sidebar',
        isSortable: true,
        description:
          'For the filter on the new blog page. Up to three, and the first is the label beside the post. Not on the current site.',
      },
    },
    {
      name: 'projects',
      type: 'relationship',
      relationTo: 'projects',
      hasMany: true,
      admin: {
        position: 'sidebar',
        appearance: 'drawer',
        isSortable: true,
        description:
          'The projects this post is about, for the new project pages. The list you pick from has a Status column that says which are drafts. Not on the current site.',
      },
    },
    {
      name: 'promoteSocial',
      type: 'checkbox',
      defaultValue: true,
      label: 'Share on social when published',
      admin: {
        position: 'sidebar',
        description: 'Shared once, after the site has been updated with it.',
      },
    },
  ],
};
