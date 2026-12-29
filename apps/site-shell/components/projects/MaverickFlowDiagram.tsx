import type { ReactNode } from 'react';

import { Diagram, DiagramEdge, DiagramNode } from '@/components/ui/Diagram';

/**
 * The five commands of the Maverick pipeline, left to right. Each column holds
 * the AI agents (marked) and the deterministic actors (plain) it uses. Human
 * review hangs off the loop in `fly`.
 */

/** A command and what it runs. `width` keeps the five columns in proportion. */
function Command({ name, width, children }: { name: string; width: number; children: ReactNode }) {
  return (
    <div className="site-maverick__column" style={{ width }}>
      <div className="site-maverick__command g2k-diagram__lane">
        maverick <b>{name}</b>
      </div>
      {children}
    </div>
  );
}

/** Agents that work side by side. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="g2k-diagram__group mt-2">
      <div className="g2k-diagram__lane">{label}</div>
      <div className="site-maverick__pair">{children}</div>
    </div>
  );
}

function Down({ label }: { label?: string }) {
  return (
    <div className="site-maverick__down">
      <DiagramEdge direction="down" />
      {label ? <span className="g2k-diagram__lane site-maverick__small">{label}</span> : null}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <div className="g2k-diagram__lane site-maverick__small">{children}</div>;
}

export default function MaverickFlowDiagram() {
  return (
    <Diagram label="The Maverick pipeline">
      <div className="site-maverick">
        <div className="site-maverick__legend g2k-diagram__note">
          <span className="site-maverick__key">
            <span className="g2k-diagram__node g2k-diagram__node-focus" />
            <span>AI agent</span>
          </span>
          <span className="site-maverick__key">
            <span className="g2k-diagram__node" />
            <span>deterministic actor</span>
          </span>
        </div>

        <div className="site-maverick__rail">
          <Command name="runway seed" width={150}>
            <DiagramNode title="Seeder" subtitle="codebase scan" focus />
            <div className="flex-1" />
            <DiagramNode title="runway/" subtitle="knowledge store" small />
          </Command>
          <DiagramEdge direction="right" />

          <Command name="plan generate" width={206}>
            <Group label="pre-flight briefing">
              <DiagramNode title="Scopist" focus small />
              <DiagramNode title="Codebase" focus small />
              <DiagramNode title="Criteria" focus small />
              <DiagramNode title="Contrarian" focus small />
            </Group>
            <Down label="synthesize" />
            <DiagramNode title="Plan Generator" subtitle="→ flight plan" focus />
          </Command>
          <DiagramEdge direction="right" />

          <Command name="refuel" width={206}>
            <Group label="briefing room">
              <DiagramNode title="Navigator" focus small />
              <DiagramNode title="Structural" focus small />
              <DiagramNode title="Recon" focus small />
              <DiagramNode title="Contrarian" focus small />
            </Group>
            <Down label="synthesize" />
            <DiagramNode title="Decomposer" subtitle="→ beads (bd)" focus />
          </Command>
          <DiagramEdge direction="right" />

          <Command name="fly" width={236}>
            <Note>for each ready bead</Note>
            <DiagramNode title="Implementer" subtitle="TDD, full tools" focus />
            <Down />
            <div className="site-maverick__triple">
              <DiagramNode title="Gate" subtitle="lint/test" small />
              <DiagramNode title="AC" subtitle="criteria" small />
              <DiagramNode title="Spec" subtitle="grep" small />
            </div>
            <Down />
            <Group label="parallel review">
              <DiagramNode title="Complete" subtitle="coverage" focus small />
              <DiagramNode title="Correct" subtitle="quality" focus small />
            </Group>
            <Down />
            <DiagramNode title="Review Fixer" subtitle="accountability" focus small />
            <div className="site-maverick__loop">
              <svg width="40" height="18" viewBox="0 0 40 18" aria-hidden="true">
                <path
                  d="M34 2v7a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <path d="M2 7l4-7 4 7z" fill="currentColor" />
              </svg>
              <span className="g2k-diagram__lane site-maverick__small">fix &amp; retry</span>
            </div>
            <DiagramNode title="Committer" subtitle="jj snapshot" small />
            <Note>once per epic</Note>
            <DiagramNode title="Aggregate Reviewer" subtitle="cross-bead audit" focus small />
          </Command>
          <DiagramEdge direction="right" />

          <Command name="land" width={150}>
            <DiagramNode title="Curator" subtitle="reorganize history" focus />
            <Down />
            <DiagramNode title="jj push + PR" small />
            <div className="flex-1" />
            <DiagramNode title="Runway" subtitle="consolidate" small />
          </Command>
        </div>

        <div className="site-maverick__exit">
          <span className="g2k-diagram__lane">
            when fix attempts exhausted in <b>fly</b>
          </span>
          <div>
            <span className="g2k-diagram__lane site-maverick__small">escalate</span>
            <DiagramEdge direction="right" />
          </div>
          <DiagramNode title="maverick review" subtitle="human approves / rejects / defers" />
          <div>
            <span className="g2k-diagram__lane site-maverick__small">correction bead</span>
            <DiagramEdge direction="right" />
          </div>
          <span className="g2k-diagram__lane">
            back to <b>fly</b>
          </span>
        </div>
      </div>
    </Diagram>
  );
}
