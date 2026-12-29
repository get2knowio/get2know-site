import type { JSX, ReactNode } from 'react';

/** The box a wide drawing scrolls in, by touch, mouse or keyboard. */
export function Diagram({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="g2k-diagram" role="group" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}

/** One box in a drawing. `focus` marks the part the drawing is about. */
export function DiagramNode({
  title,
  subtitle,
  focus = false,
  small = false,
}: {
  title: string;
  subtitle?: string;
  focus?: boolean;
  small?: boolean;
}) {
  const className = ['g2k-diagram__node', focus && 'g2k-diagram__node-focus', small && 'g2k-diagram__node-small']
    .filter(Boolean)
    .join(' ');
  return (
    <div className={className}>
      <div className="g2k-diagram__name">{title}</div>
      {subtitle ? <div className="g2k-diagram__note">{subtitle}</div> : null}
    </div>
  );
}

const EDGES = {
  right: { width: 24, height: 12, line: 'M0 6h18', head: 'M17 2l7 4-7 4z' },
  down: { width: 12, height: 18, line: 'M6 0v12', head: 'M2 11l4 7 4-7z' },
  up: { width: 12, height: 24, line: 'M6 24V6', head: 'M2 7l4-7 4 7z' },
  both: { width: 48, height: 18, line: 'M0 5h42M48 13H6', head: 'M41 1l7 4-7 4zM7 9l-7 4 7 4z' },
} as const;

export function DiagramEdge({ direction }: { direction: keyof typeof EDGES }): JSX.Element {
  const { width, height, line, head } = EDGES[direction];
  return (
    <svg className="g2k-diagram__edge" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d={head} fill="currentColor" />
    </svg>
  );
}
