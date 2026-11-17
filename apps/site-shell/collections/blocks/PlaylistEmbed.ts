import type { Block } from 'payload';

/**
 * In-body PlaylistEmbed block (FR-015) — maps to the site's existing MDX
 * <PlaylistEmbed> component.
 */
export const PlaylistEmbedBlock: Block = {
  slug: 'playlistEmbed',
  interfaceName: 'PlaylistEmbedBlock',
  fields: [
    {
      name: 'playlistId',
      type: 'text',
      required: true,
      admin: { description: 'The playlist identifier passed to <PlaylistEmbed>.' },
    },
  ],
};
