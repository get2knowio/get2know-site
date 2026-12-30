import type { Field, GlobalConfig } from 'payload';

import { publishedOrAuth } from '../collections/access/published';
import { validLinkUrl } from '../collections/fields/link-url';
import { rowLabel } from '../collections/fields/row-label';
import { onPublishGlobal, rememberPublicGlobal } from '../collections/hooks/publish';
import { aboutPreviewUrl } from '../collections/preview';

const familyBlurb = (name: string, label: string): Field => ({
  name,
  type: 'group',
  label,
  fields: [
    { name: 'title', type: 'text', admin: { description: 'A few words, such as who it is for. A family with neither field filled in isn’t shown.' } },
    {
      name: 'description',
      type: 'textarea',
      admin: {
        description: 'A sentence or two. Leave project names out; the page lists the published ones itself.',
      },
    },
  ],
});

/**
 * The About page of the new design (spec 013, FR-022; spec 019). It starts
 * empty and unpublished: the wording is settled when launch content is written.
 * Until it is published there is no such page and nothing links to it.
 */
export const About: GlobalConfig = {
  slug: 'about',
  label: 'About',
  admin: {
    group: 'Write',
    description:
      'The About page of the new design. Publishing it also puts About in the menu and footer, and unpublishing takes both away. Not on the current site.',
    livePreview: { url: aboutPreviewUrl },
    preview: () => aboutPreviewUrl,
  },
  access: { read: publishedOrAuth },
  versions: { drafts: true },
  hooks: { beforeChange: [rememberPublicGlobal], afterChange: [onPublishGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Studio',
          description: 'The top of the page.',
          fields: [
            {
              name: 'headline',
              type: 'text',
              required: true,
              admin: { description: 'The large line at the top of the page, and all it needs.' },
            },
            {
              name: 'introduction',
              type: 'textarea',
              admin: { description: 'The paragraph under the headline.' },
            },
            {
              name: 'belief',
              type: 'textarea',
              label: 'What we believe',
              admin: { description: 'One statement, shown large above the principles.' },
            },
            {
              name: 'principles',
              type: 'array',
              maxRows: 8,
              labels: { singular: 'Principle', plural: 'Principles' },
              admin: {
                initCollapsed: true,
                description: 'Up to eight, in the order shown.',
                components: rowLabel('title', 'Principle'),
              },
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  admin: { description: 'A few words, shown in bold.' },
                },
                { name: 'text', type: 'textarea', required: true, admin: { description: 'One sentence.' } },
              ],
            },
          ],
        },
        {
          label: 'Families',
          description: 'The three kinds of work, each with its published projects listed under it.',
          fields: [
            {
              name: 'families',
              type: 'group',
              label: false,
              fields: [
                familyBlurb('developerTools', 'Developer tools'),
                familyBlurb('selfHostedInfrastructure', 'Self-hosted infrastructure'),
                familyBlurb('applications', 'Applications'),
              ],
            },
          ],
        },
        {
          label: 'Founder',
          description: 'The section about who is behind the studio.',
          fields: [
            {
              name: 'founder',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'portrait',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { description: 'A photo from Images, cut to a tall shape here and to a circle beside posts. Its alt text is edited on the image itself.' },
                },
                { name: 'name', type: 'text', admin: { description: 'Shown beside the portrait, and as the author of every post. Without it, neither shows.' } },
                { name: 'role', type: 'text', admin: { description: 'The line under the name, here and at the end of every post.' } },
                { name: 'biography', type: 'textarea', admin: { description: 'One paragraph.' } },
                {
                  name: 'quote',
                  type: 'textarea',
                  admin: { description: 'Shown large under the biography. Leave out the quote marks.' },
                },
                {
                  name: 'links',
                  type: 'array',
                  labels: { singular: 'Link', plural: 'Links' },
                  admin: {
                    initCollapsed: true,
                    description: 'Shown under the quote, such as GitHub.',
                    components: rowLabel('label', 'Link'),
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'label',
                          type: 'text',
                          required: true,
                          admin: { width: '40%', description: 'The words on the link.' },
                        },
                        {
                          name: 'url',
                          type: 'text',
                          required: true,
                          label: 'Address',
                          validate: (value: unknown) =>
                            value ? validLinkUrl(value) : 'Add the address this link goes to.',
                          admin: { width: '60%', placeholder: 'https://', description: 'Where it goes.' },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Contact',
          description: 'The box at the end of the page, beside a link to the studio on GitHub. With nothing here, the box goes too.',
          fields: [
            {
              name: 'contact',
              type: 'group',
              label: false,
              fields: [
                { name: 'heading', type: 'text', admin: { description: 'The title of the box.' } },
                { name: 'text', type: 'textarea', admin: { description: 'One or two sentences.' } },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'buttonLabel',
                      type: 'text',
                      admin: { width: '40%', description: 'The words on the button. Blank for no button.' },
                    },
                    {
                      name: 'buttonUrl',
                      type: 'text',
                      label: 'Button address',
                      validate: validLinkUrl,
                      admin: { width: '60%', description: 'Where the button goes: https://, mailto: or / for a page on this site.' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
