import type { GlobalConfig } from 'payload';

import { publishedOrAuth } from '../collections/access/published';
import { validLinkUrl } from '../collections/fields/link-url';
import { onPublishGlobal, rememberPublicGlobal } from '../collections/hooks/publish';

/**
 * The last tab on the new homepage, always there after the projects (spec 013,
 * FR-021). The migration that adds it also publishes the starting words below,
 * so the tab has something to show from the first day.
 */
export const WhatsNext: GlobalConfig = {
  slug: 'whats-next',
  label: "What's next",
  admin: {
    group: 'Write',
    description: 'The last tab on the new homepage, after your projects. Not on the current site.',
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: { beforeChange: [rememberPublicGlobal], afterChange: [onPublishGlobal] },
  fields: [
    {
      name: 'headline',
      type: 'text',
      required: true,
      defaultValue: "get 2 know what's next.",
      admin: { description: 'The large line on the tab.' },
    },
    {
      name: 'line',
      type: 'text',
      label: 'Supporting line',
      defaultValue: "We add new projects as they're ready, so check back soon.",
      admin: { description: 'The sentence under the headline.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'linkLabel',
          type: 'text',
          label: 'Link label',
          defaultValue: 'Follow by RSS',
          admin: { width: '50%', description: 'The words on the link. Leave both blank for no link.' },
        },
        {
          name: 'linkUrl',
          type: 'text',
          label: 'Link address',
          defaultValue: '/rss.xml',
          validate: validLinkUrl,
          admin: { width: '50%', description: 'Where the link goes. Start with / for a page on this site.' },
        },
      ],
    },
  ],
};
