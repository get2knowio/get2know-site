import { Diagram, DiagramEdge, DiagramNode } from '@/components/ui/Diagram';

function Link({ label }: { label: string }) {
  return (
    <div className="site-climax__link">
      <span className="g2k-diagram__lane">{label}</span>
      <DiagramEdge direction="both" />
    </div>
  );
}

/** How CLImax sits between an MCP client and a command-line tool. */
export default function ClimaxFlowDiagram() {
  return (
    <Diagram label="How CLImax works">
      <div className="site-climax">
        <div className="site-climax__row">
          <DiagramNode title="MCP Client" subtitle="Claude, Cursor, etc." />
          <Link label="MCP" />
          <DiagramNode title="CLImax" subtitle="reads YAML, runs commands" focus />
          <Link label="subprocess" />
          <DiagramNode title="Target CLI" subtitle="git, claude, docker…" />
        </div>
        <div className="site-climax__files">
          <div>
            <DiagramEdge direction="up" />
            <DiagramNode title="config.yaml" subtitle="tool definitions" />
          </div>
          <div>
            <DiagramEdge direction="up" />
            <DiagramNode title="policy.yaml" subtitle="optional constraints" />
          </div>
        </div>
      </div>
    </Diagram>
  );
}
