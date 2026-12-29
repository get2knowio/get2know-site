/** The four cards on the Maverick page, under "What Makes Maverick Different". */
interface InnovationCard {
  number: string;
  title: string;
  versus: string;
  body: string;
}

const CARDS: InnovationCard[] = [
  {
    number: '01',
    title: 'Human On The Side, Not In The Loop',
    versus: "Most 'human in the loop' tools turn you into the bottleneck.",
    body: "When agents exhaust their fix attempts, they create an assumption bead tagged for human review and keep flying. You answer when you're ready — from a phone, a laptop, on the train. And because Maverick uses Jujutsu (not git) for writes, your correction can land fifteen beads later and still flow backward into the original commit and forward through every commit built on top of it. Answer late. The implications fix themselves.",
  },
  {
    number: '02',
    title: 'Maximize Your Subscriptions',
    versus: "Lock-in to one provider is a tax on subscriptions you're already paying.",
    body: "Per-actor provider routing lets you assign Claude Opus to the implementer, Copilot's code model to the fixer, and Gemini to the reviewer — all in the same fly run. Connections are cached per provider and reused across steps. Use the right model for each role; don't pay for a Ferrari to fix a typo.",
  },
  {
    number: '03',
    title: 'A Project That Learns',
    versus: 'Most agent tools start every session amnesiac.',
    body: "The Runway knowledge store records bead outcomes, review findings, and fix attempts as JSONL alongside your code. After landing, consolidation distills episodic records into semantic summaries committed back to the repo. The next fly run reads them automatically — so the same mistake doesn't get made twice. Your project gets smarter the more it runs.",
  },
  {
    number: '04',
    title: 'No Silent Skipping',
    versus: '"I addressed all the issues" is not a verifiable claim — until now.',
    body: 'Every review finding flows through an Issue Registry that tracks it to a final state: fixed, blocked (with technical justification), or deferred (with explanation). A fixer that quietly skipped two findings gets bounced back. Unresolved items become GitHub tech-debt issues automatically. This single rule eliminates the entire class of "the agent claimed it was done but it wasn\'t" failures.',
  },
];

export default function MaverickInnovations() {
  return (
    <div className="site-innovations">
      <p>
        <strong>What Makes Maverick Different</strong>
        <br />
        <span className="muted">four innovations that aren&rsquo;t available anywhere else</span>
      </p>
      <div className="site-innovations__grid">
        {CARDS.map((card) => (
          <div key={card.number} className="g2k-card">
            <p className="site-innovations__number meta">{card.number}</p>
            <h3>{card.title}</h3>
            <p className="site-innovations__versus body-sm">{card.versus}</p>
            <p>{card.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
