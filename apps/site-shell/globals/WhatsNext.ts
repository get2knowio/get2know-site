import type { GlobalConfig } from 'payload';

import { publishedOrAuth } from '../collections/access/published';
import { validLinkUrl } from '../collections/fields/link-url';
import { onPublishGlobal, rememberPublicGlobal } from '../collections/hooks/publish';
import { homepagePreviewUrl } from '../collections/preview';
import { WHATS_NEXT_START, WHATS_NEXT_TAB } from '../lib/home/whats-next';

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
    description:
      'The last tab on the new homepage, after your projects. It is always there: unpublished, it goes back to its starting words. Not on the current site.',
    livePreview: { url: homepagePreviewUrl(WHATS_NEXT_TAB) },
    preview: () => homepagePreviewUrl(WHATS_NEXT_TAB),
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: { beforeChange: [rememberPublicGlobal], afterChange: [onPublishGlobal] },
  fields: [
    {
      name: 'headline',
      type: 'text',
      required: true,
      defaultValue: WHATS_NEXT_START.headline,
      admin: { description: 'The large line on the tab. Start it with "get 2 know" and those words are drawn as the logo.' },
    },
    {
      name: 'line',
      type: 'text',
      label: 'Supporting line',
      defaultValue: WHATS_NEXT_START.line,
      admin: { description: 'The sentence under the headline.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'linkLabel',
          type: 'text',
          label: 'Link label',
          defaultValue: WHATS_NEXT_START.linkLabel,
          admin: { width: '50%', description: 'The words on the link. Leave both blank for no link.' },
        },
        {
          name: 'linkUrl',
          type: 'text',
          label: 'Link address',
          defaultValue: WHATS_NEXT_START.linkUrl,
          validate: validLinkUrl,
          admin: { width: '50%', description: 'Where the link goes. Start with / for a page on this site.' },
        },
      ],
    },
  ],
};
