import type { JSX } from 'react';
import React from 'react';

/**
 * Renders the `flowDiagram` Lexical block (see collections/blocks/FlowDiagram.ts).
 *
 * Layout: a single ordered list that is a row on desktop and a column on
 * mobile, so a five-step chain stays readable at 375px without horizontal
 * scrolling — the failure mode of the ASCII-art code block this replaces.
 *
 * Accessibility: the steps are a real <ol>, so order is conveyed structurally
 * rather than by the arrow glyphs. The connectors are decorative and hidden
 * from assistive tech.
 *
 * Theming follows the project diagrams — g2k design tokens via inline
 * `hsl(var(--token))` so the diagram tracks light/dark automatically.
 *
 * `docs/flow-diagram-preview.html` renders this markup standalone at desktop
 * and mobile widths for design review without running the app.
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

const DEFAULT_ACCENT = 'g2k-teal';
const ALLOWED_ACCENTS = new Set(['g2k-teal', 'g2k-brass', 'g2k-copper', 'g2k-coral']);

/** Guards against an unknown token reaching the stylesheet as `var(--junk)`. */
function safeAccent(accent: string | null | undefined): string {
  return accent && ALLOWED_ACCENTS.has(accent) ? accent : DEFAULT_ACCENT;
}

function Connector({ accent }: { accent: string }): JSX.Element {
  return (
    <div
      aria-hidden="true"
      className="flex shrink-0 select-none items-center justify-center self-center px-0 py-1 leading-none md:px-1.5 md:py-0"
      style={{ color: `hsl(var(--${accent}) / 0.55)` }}
    >
      <span className="text-sm md:hidden">↓</span>
      <span className="hidden text-sm md:inline">→</span>
    </div>
  );
}

function Step({
  label,
  index,
  accent,
}: {
  label: string;
  index: number;
  accent: string;
}): JSX.Element {
  return (
    <li className="flex md:min-w-0 md:flex-1">
      <div
        className="flex w-full min-w-0 flex-col items-center justify-start gap-1.5 rounded-md px-3 py-2.5 text-center"
        style={{
          backgroundColor: 'hsl(var(--g2k-bg-raised))',
          border: '1.5px solid hsl(var(--g2k-border))',
          boxShadow: 'var(--g2k-shadow-sm), var(--g2k-shadow-inset)',
        }}
      >
        <span
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-semibold leading-none"
          style={{
            backgroundColor: `hsl(var(--${accent}) / 0.12)`,
            color: `hsl(var(--${accent}))`,
            border: `1px solid hsl(var(--${accent}) / 0.3)`,
          }}
        >
          {index}
        </span>
        {/*
          `overflowWrap: anywhere` rather than Tailwind's `break-words`
          (overflow-wrap: break-word): only `anywhere` reduces the element's
          min-content width, which is what actually lets an equal-width flex
          column shrink below its longest token. Without it a label like
          `AssumeRole(tenant = <wid>)` forces the column wider than its share
          and spills over the box border.
        */}
        <span
          className="min-w-0 font-mono text-[11px] font-medium leading-snug text-g2k-fg-secondary md:text-xs"
          style={{ overflowWrap: 'anywhere' }}
        >
          {label}
        </span>
      </div>
    </li>
  );
}

export function FlowDiagram({ steps, accent, caption }: FlowDiagramProps): JSX.Element | null {
  const resolved = safeAccent(accent);
  const labels = (Array.isArray(steps) ? steps : [])
    .map((s) => (typeof s?.label === 'string' ? s.label.trim() : ''))
    .filter((l) => l.length > 0);

  if (labels.length === 0) return null;

  return (
    <figure className="my-8">
      <ol className="m-0 flex list-none flex-col gap-0 p-0 md:flex-row md:items-stretch">
        {labels.map((label, i) => (
          <React.Fragment key={`${i}-${label}`}>
            <Step label={label} index={i + 1} accent={resolved} />
            {i < labels.length - 1 ? <Connector accent={resolved} /> : null}
          </React.Fragment>
        ))}
      </ol>
      {caption ? (
        <figcaption className="mt-3 text-center text-sm text-g2k-fg-muted">{caption}</figcaption>
      ) : null}
    </figure>
  );
}

export default FlowDiagram;
