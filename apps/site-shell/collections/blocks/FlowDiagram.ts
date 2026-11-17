import type { Block } from 'payload';

/**
 * In-body horizontal flow diagram (FR-015).
 *
 * The MDX era expressed sequential flows either as hand-built React components
 * (see `components/projects/*FlowDiagram.tsx`) or as ASCII art inside a fenced
 * code block. Neither travels well: the first needs a code change and a deploy
 * per diagram, the second is monospace art that does not reflow on mobile and
 * reads poorly to screen readers.
 *
 * This block is the authorable middle ground — an ordered list of short step
 * labels, rendered left-to-right on desktop and stacked on mobile by
 * `components/blog-post/FlowDiagram.tsx`. New flow diagrams need no code
 * change; only the steps are authored in the CMS.
 *
 * Steps are intentionally label-only. A flow diagram earns its place by being
 * scannable; explanatory detail belongs in the prose around it.
 */
export const FlowDiagramBlock: Block = {
  slug: 'flowDiagram',
  interfaceName: 'FlowDiagramBlock',
  labels: { singular: 'Flow Diagram', plural: 'Flow Diagrams' },
  fields: [
    {
      name: 'steps',
      type: 'array',
      required: true,
      minRows: 2,
      labels: { singular: 'Step', plural: 'Steps' },
      admin: {
        description:
          'Ordered steps. Rendered left to right on desktop, stacked on mobile. Keep labels short — long labels force every column narrow.',
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          required: true,
          admin: { description: 'Short step label, e.g. "verify token".' },
        },
      ],
    },
    {
      name: 'accent',
      type: 'select',
      defaultValue: 'g2k-teal',
      options: [
        { label: 'Teal', value: 'g2k-teal' },
        { label: 'Brass', value: 'g2k-brass' },
        { label: 'Copper', value: 'g2k-copper' },
        { label: 'Coral', value: 'g2k-coral' },
      ],
      admin: {
        description: 'Design-token accent used for the step numbers and connectors.',
      },
    },
    {
      name: 'caption',
      type: 'text',
      admin: { description: 'Optional caption rendered beneath the diagram.' },
    },
  ],
};

export default FlowDiagramBlock;
