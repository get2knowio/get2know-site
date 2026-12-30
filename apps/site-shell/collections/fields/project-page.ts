import type { Field, SelectFieldSingleValidation, TextFieldSingleValidation } from 'payload';
import { select, text } from 'payload/shared';

import { PROJECT_PALETTE } from '../../lib/design/project-palette';
import { PROJECT_FAMILIES } from '../../lib/projects/families';

import { rowLabel } from './row-label';

/**
 * The fields the redesign adds to a project (spec 013). Nothing on the current
 * site reads them, and none is needed to save or publish a project that isn't
 * on the homepage.
 */

const TERMINAL_MAX_LINES = 8;

const isBlank = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/**
 * What a homepage tab can't do without (FR-010). Payload skips `validate` when
 * it saves a draft, so this only ever stops a publish.
 */
const neededOnHomepage = (value: unknown, data: unknown, message: string): true | string =>
  !(data as { onHomepage?: boolean | null }).onHomepage || !isBlank(value) || message;

const homepageSelect =
  (message: string): SelectFieldSingleValidation =>
  (value, options) => {
    const needed = neededOnHomepage(value, options.data, message);
    return needed === true ? select(value, options) : needed;
  };

const homepageText =
  (message: string): TextFieldSingleValidation =>
  (value, options) => {
    const needed = neededOnHomepage(value, options.data, message);
    return needed === true ? text(value, options) : needed;
  };

/** An archived project is only in the archive, so it can't have a homepage tab too (spec 018, FR-031). */
const archivedLeavesHomepage: SelectFieldSingleValidation = (value, options) =>
  value === 'archived' && (options.data as { onHomepage?: boolean | null }).onHomepage
    ? 'An archived project can’t be on the homepage. Untick "Show on the homepage", or pick another status.'
    : select(value, options);

/** Sidebar: how the project is filed, and whether it is on the homepage. */
export const projectFilingFields: Field[] = [
  {
    name: 'family',
    type: 'select',
    options: Object.entries(PROJECT_FAMILIES).map(([value, label]) => ({ label, value })),
    validate: homepageSelect('Pick a family. A homepage project needs one.'),
    admin: { position: 'sidebar', description: 'The group it is listed under on the new Projects page. Without one, it is under "More projects".' },
  },
  {
    // Named `lifecycle`, not another `status`: `status` still drives the current
    // site, and Payload's drafts own `_status`.
    name: 'lifecycle',
    type: 'select',
    label: 'Status',
    options: [
      { label: 'Active', value: 'active' },
      { label: 'Preview', value: 'preview' },
      { label: 'Research', value: 'research' },
      { label: 'Deprecated', value: 'deprecated' },
      { label: 'Archived', value: 'archived' },
    ],
    validate: archivedLeavesHomepage,
    admin: {
      position: 'sidebar',
      description:
        'The badge on the new project page and cards. An archived project moves to the archive at the end of the new Projects page.',
    },
  },
  {
    name: 'onHomepage',
    type: 'checkbox',
    defaultValue: false,
    label: 'Show on the homepage',
    admin: {
      position: 'sidebar',
      description:
        'Gives it a tab on the new homepage, in the order above, and a large card on the new Projects page. Other projects go in the smaller list. Up to six tabs look best.',
    },
  },
  {
    name: 'homepagePreview',
    type: 'ui',
    admin: {
      position: 'sidebar',
      condition: (data) => Boolean((data as { onHomepage?: boolean | null }).onHomepage),
      components: {
        Field: { path: '/components/admin/HomepagePreviewLink', exportName: 'HomepagePreviewLink' },
      },
    },
  },
];

/**
 * Sidebar: when the project was announced, and what may be said before that
 * (spec 014). An assistant's key can change neither (../hooks/owner-publishes.ts).
 */
export const projectAnnouncingFields: Field[] = [
  {
    name: 'announcedAt',
    type: 'date',
    label: 'Announced',
    admin: {
      position: 'sidebar',
      date: { pickerAppearance: 'dayAndTime' },
      condition: (data) => Boolean((data as { announcedAt?: string | null }).announcedAt),
      description:
        'Set by itself the first time this is published. Clear it only if that was a mistake: unpublish the project first, then clear this and save, and its name is protected again.',
    },
  },
  {
    name: 'nameAllowed',
    type: 'checkbox',
    defaultValue: false,
    label: 'Its name may appear before it is announced',
    admin: {
      position: 'sidebar',
      condition: (data) => !(data as { announcedAt?: string | null }).announcedAt,
      description:
        'Until you publish this project, a site update stops if its name is anywhere on the site. Tick this if a post has to mention it, or if its name is an everyday word. Its address, repository and images stay protected.',
    },
  },
];

/** "Look" tab: what the homepage tab and the top of the project page show. */
export const projectLookFields: Field[] = [
  {
    type: 'row',
    fields: [
      {
        name: 'phrase',
        type: 'text',
        maxLength: 24,
        label: 'get 2 know your…',
        validate: homepageText('Add the phrase. A homepage project needs one.'),
        admin: {
          width: '50%',
          placeholder: 'workshop',
          description:
            'Finishes "get 2 know your…" on the new homepage and project page. Leave out "your" and the full stop. Up to 24 characters.',
        },
      },
      {
        name: 'color',
        type: 'select',
        options: PROJECT_PALETTE.map(({ label, value }) => ({ label, value })),
        validate: homepageSelect('Pick a color. A homepage project needs one.'),
        admin: {
          width: '50%',
          description: 'The background of its homepage tab, card and project page in the new design.',
        },
      },
    ],
  },
  {
    name: 'logo',
    type: 'upload',
    relationTo: 'artwork',
    filterOptions: { kind: { equals: 'logo' } },
    admin: {
      description: 'SVG or PNG, for the new homepage and project page. Without one, the name is shown in type.',
    },
  },
  {
    name: 'picture',
    type: 'group',
    label: 'Main picture',
    admin: { description: 'Shown beside the summary on the new homepage and project page.' },
    fields: [
      {
        name: 'kind',
        type: 'select',
        label: 'Show',
        options: [
          { label: 'A screenshot', value: 'screenshot' },
          { label: 'A terminal example', value: 'terminal' },
          { label: 'Nothing', value: 'none' },
        ],
        admin: { description: 'Switching keeps what you entered for the other choice.' },
      },
      {
        name: 'screenshot',
        type: 'upload',
        relationTo: 'artwork',
        filterOptions: { kind: { equals: 'screenshot' } },
        admin: {
          description: 'PNG or WebP, shown as sharp as you upload it.',
          condition: (_, siblingData) => (siblingData as { kind?: string }).kind === 'screenshot',
        },
      },
      {
        name: 'terminal',
        type: 'textarea',
        label: 'Terminal example',
        validate: (value: unknown) =>
          typeof value !== 'string' ||
          value.replace(/\n+$/, '').split('\n').length <= TERMINAL_MAX_LINES ||
          `Keep it to ${TERMINAL_MAX_LINES} lines.`,
        admin: {
          rows: TERMINAL_MAX_LINES,
          description: `Up to ${TERMINAL_MAX_LINES} lines, shown exactly as typed.`,
          condition: (_, siblingData) => (siblingData as { kind?: string }).kind === 'terminal',
        },
      },
    ],
  },
];

/** "Page" tab: the sections above the write-up on the new project page. */
export const projectPageFields: Field[] = [
  {
    name: 'whatItDoes',
    type: 'group',
    label: 'What it does',
    admin: { description: 'The first section of the new project page. Hidden while it is empty.' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        admin: { description: 'The large line at the top of the section.' },
      },
      {
        name: 'lead',
        type: 'textarea',
        label: 'Opening line',
        admin: { description: 'One sentence under the heading.' },
      },
      {
        name: 'benefits',
        type: 'array',
        maxRows: 6,
        labels: { singular: 'Benefit', plural: 'Benefits' },
        admin: {
          initCollapsed: true,
          description: 'Up to six, in the order shown.',
          components: rowLabel('title', 'Benefit'),
        },
        fields: [
          { name: 'title', type: 'text', required: true, admin: { description: 'A few words, shown in bold.' } },
          { name: 'text', type: 'textarea', required: true, admin: { description: 'A sentence or two.' } },
        ],
      },
    ],
  },
  {
    name: 'howItWorks',
    type: 'group',
    label: 'How it works',
    admin: { description: 'The second section of the new project page. Hidden while it is empty.' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        admin: { description: 'The large line at the top of the section.' },
      },
      {
        name: 'steps',
        type: 'array',
        maxRows: 6,
        labels: { singular: 'Step', plural: 'Steps' },
        admin: {
          initCollapsed: true,
          description: 'Up to six, numbered in this order.',
          components: rowLabel('title', 'Step'),
        },
        fields: [
          { name: 'title', type: 'text', required: true, admin: { description: 'A few words, shown in bold.' } },
          { name: 'text', type: 'textarea', required: true, admin: { description: 'A sentence or two.' } },
        ],
      },
    ],
  },
  {
    name: 'gettingStarted',
    type: 'group',
    label: 'Getting started',
    admin: { description: 'The third section of the new project page. Hidden while it is empty.' },
    fields: [
      {
        name: 'heading',
        type: 'text',
        admin: { description: 'The large line at the top of the section.' },
      },
      {
        name: 'steps',
        type: 'array',
        maxRows: 6,
        labels: { singular: 'Step', plural: 'Steps' },
        admin: {
          initCollapsed: true,
          description: 'Up to six, numbered in this order.',
          components: rowLabel('text', 'Step'),
        },
        fields: [
          { name: 'text', type: 'textarea', required: true, admin: { description: 'One instruction.' } },
        ],
      },
      {
        name: 'code',
        type: 'textarea',
        label: 'Code example',
        admin: { rows: 6, description: 'Shown beside the steps exactly as typed, spaces included.' },
      },
    ],
  },
  {
    type: 'row',
    fields: [
      {
        name: 'repository',
        type: 'text',
        label: 'GitHub repository',
        validate: (value: unknown) =>
          isBlank(value) ||
          (typeof value === 'string' && /^[a-z\d](?:[a-z\d-]{0,38})\/[\w.-]{1,100}$/i.test(value)) ||
          'Enter it as owner/name, for example example-org/lantern.',
        admin: {
          width: '50%',
          placeholder: 'owner/name',
          description:
            'A public repository. Each site update reads its latest release and license from GitHub for the new project page, so neither is typed here.',
        },
      },
      {
        name: 'runsOn',
        type: 'text',
        label: 'Runs on',
        admin: {
          width: '50%',
          placeholder: 'Your own hardware',
          description: 'A few words for the facts box on the new project page.',
        },
      },
    ],
  },
  {
    name: 'related',
    type: 'array',
    maxRows: 3,
    label: 'Related projects',
    labels: { singular: 'Related project', plural: 'Related projects' },
    admin: {
      initCollapsed: false,
      description:
        'Up to three, for "Works well with" on the new project page. It adds nothing to the other project.',
    },
    fields: [
      {
        // Not `required`: deleting a project empties this column, and the entry
        // that pointed at it still has to save. Empty rows are dropped by
        // `tidyRelatedProjects`.
        name: 'project',
        type: 'relationship',
        relationTo: 'projects',
        filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
        admin: {
          appearance: 'drawer',
          description:
            'The list you pick from has a Status column that says which projects are drafts. A draft can be linked, and stays private.',
        },
      },
      {
        name: 'note',
        type: 'text',
        label: 'How they fit together',
        admin: { description: 'Optional. One line under its name.' },
      },
    ],
  },
];
