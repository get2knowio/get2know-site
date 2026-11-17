import type { Block } from 'payload';

/**
 * In-body project diagram block. The MDX-era project `details` embedded custom
 * React diagram components by name (`<ClimaxFlowDiagram/>`, `<MaverickFlowDiagram/>`,
 * `<MaverickInnovations/>`); this block preserves them in Lexical so the detail
 * page renders the real diagrams (not literal text). The renderer maps
 * `component` → the corresponding React component.
 */
export const ProjectDiagramBlock: Block = {
  slug: 'projectDiagram',
  interfaceName: 'ProjectDiagramBlock',
  fields: [
    {
      name: 'component',
      type: 'select',
      required: true,
      options: ['ClimaxFlowDiagram', 'MaverickFlowDiagram', 'MaverickInnovations'],
      admin: { description: 'The project diagram component to render at this position.' },
    },
  ],
};
