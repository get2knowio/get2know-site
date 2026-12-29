import type { JSX } from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * Renders the `flowDiagram` block (see collections/blocks/FlowDiagram.ts).
 *
 * The steps are a real <ol>, in a row on a wide screen and a column on a phone,
 * so a five-step chain needs no scrolling at 360px. The numbers and arrows are
 * drawn; the order is in the list itself.
 *
 * The CMS stores an accent by its old name. The design has two marks, teal and
 * copper, so the names map onto those and no post has to be edited.
 */
export interface FlowDiagramStep {
  label?: string | null;
  id?: string | null;
}

export interface FlowDiagramProps {
  steps: FlowDiagramStep[];
  accent?: string | null;
  caption?: string | null;
}

const COPPER_ACCENTS = new Set(['g2k-brass', 'g2k-copper', 'g2k-coral']);

export function FlowDiagram({ steps, accent, caption }: FlowDiagramProps): JSX.Element | null {
  const labels = steps
    .map((step) => (typeof step?.label === 'string' ? step.label.trim() : ''))
    .filter((label) => label.length > 0);
  if (labels.length === 0) return null;

  const isCopper = accent ? COPPER_ACCENTS.has(accent) : false;
  return (
    <figure>
      <ol className={isCopper ? 'g2k-flow g2k-flow-copper' : 'g2k-flow'}>
        {labels.map((label, i) => (
          <li key={`${i}-${label}`} className="g2k-flow__item">
            <span className="g2k-flow__step">
              <span className="g2k-flow__number" aria-hidden="true">
                {i + 1}
              </span>
              <span className="g2k-flow__label">{label}</span>
            </span>
            {i < labels.length - 1 ? (
              <ArrowRight className="g2k-flow__arrow" aria-hidden="true" strokeWidth={1.5} />
            ) : null}
          </li>
        ))}
      </ol>
      {caption ? <figcaption className="g2k-figcaption caption">{caption}</figcaption> : null}
    </figure>
  );
}
