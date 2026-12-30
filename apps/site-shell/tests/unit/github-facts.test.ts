/** @jest-environment node */
import { readFactsFor, readGitHubFacts } from '@/lib/projects/github';

const RELEASE = {
  tag_name: 'v2.0.0',
  published_at: '2026-11-02T08:00:00Z',
  html_url: 'https://github.com/example-org/lantern/releases/tag/v2.0.0',
  prerelease: false,
};

/** GitHub, with only these answers. Anything else is a 404. */
function gitHub(answers: Record<string, unknown>) {
  const asked: { url: string; headers: string[] }[] = [];
  const fetcher = ((url: string, init: RequestInit) => {
    asked.push({ url, headers: Object.keys(init.headers as object) });
    const answer = answers[url.replace('https://api.github.com/repos/', '')];
    if (answer instanceof Error) return Promise.reject(answer);
    if (typeof answer === 'number') return Promise.resolve(new Response('', { status: answer }));
    return Promise.resolve(answer === undefined ? new Response('{}', { status: 404 }) : Response.json(answer));
  }) as typeof fetch;
  return { fetcher, asked };
}

describe('facts from GitHub (spec 018, FR-023 to FR-026)', () => {
  it('reads the latest release and the license, with no key', async () => {
    const { fetcher, asked } = gitHub({
      'example-org/lantern': { license: { spdx_id: 'MIT' } },
      'example-org/lantern/releases/latest': RELEASE,
    });
    expect(await readGitHubFacts('example-org/lantern', fetcher)).toMatchObject({
      release: { name: 'v2.0.0', date: RELEASE.published_at, isPreRelease: false },
      license: 'MIT',
    });
    expect(asked).toHaveLength(2);
    expect(asked.flatMap(({ headers }) => headers)).not.toContain('Authorization');
  });

  it('falls back to the newest pre-release, never a draft', async () => {
    const { fetcher } = gitHub({
      'example-org/lantern': { license: { spdx_id: 'NOASSERTION' } },
      'example-org/lantern/releases?per_page=10': [
        { ...RELEASE, tag_name: 'v3-draft', draft: true },
        { ...RELEASE, tag_name: 'v3.0.0-rc.1', prerelease: true },
        { ...RELEASE, tag_name: 'v3.0.0-beta.1', prerelease: true },
      ],
    });
    expect(await readGitHubFacts('example-org/lantern', fetcher)).toMatchObject({
      release: { name: 'v3.0.0-rc.1', isPreRelease: true },
      license: null,
    });
  });

  it('has neither for a repository without them', async () => {
    const { fetcher } = gitHub({ 'example-org/lantern': { license: null } });
    expect(await readGitHubFacts('example-org/lantern', fetcher)).toMatchObject({ release: null, license: null });
  });

  it('never fails an update, and says which projects went without', async () => {
    const { fetcher } = gitHub({
      'example-org/lantern': { license: { spdx_id: 'MIT' } },
      'example-org/busy': 403,
      'example-org/away': new Error('timed out'),
    });
    const { facts, unread } = await readFactsFor(
      [
        { id: 1, name: 'Lantern', repository: 'example-org/lantern' },
        { id: 2, name: 'Busy', repository: 'example-org/busy' },
        { id: 3, name: 'Away', repository: 'example-org/away' },
        { id: 4, name: 'Private', repository: 'example-org/private' },
        { id: 5, name: 'None' },
      ],
      fetcher,
    );
    expect(Object.keys(facts)).toEqual(['example-org/lantern']);
    expect(unread.map(({ title }) => title).sort()).toEqual(['Away', 'Busy', 'Private']);
  });
});
