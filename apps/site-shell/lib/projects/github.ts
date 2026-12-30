/**
 * A project's latest release and license, as GitHub has them (spec 018, FR-023
 * to FR-026). Read without a key or an account, and only the repository's name
 * is sent. Nothing here may stop a site update: whatever goes wrong, the answer
 * is `null` and the page goes without.
 *
 * A site update reads them once, before the pages are made, and hands them over
 * in the environment (scripts/build-static.ts). The CMS server, which draws the
 * previews, asks GitHub itself and remembers the answer for an hour.
 */
export interface Release {
  name: string;
  /** An ISO date. */
  date: string;
  url: string;
  isPreRelease: boolean;
}

export interface GitHubFacts {
  release: Release | null;
  /** Its short name, such as "MIT". */
  license: string | null;
  /** When they were read, as an ISO date. */
  readAt: string;
}

/** By repository. One that couldn't be read isn't in it. */
export type FactsByRepository = Record<string, GitHubFacts>;

const API = 'https://api.github.com/repos/';
const TIMEOUT_MS = 5_000;
const REMEMBER_MS = 60 * 60_000;
/** Handed to `next build` by the site update. */
export const FACTS_ENV = 'GITHUB_FACTS';

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

/** `null` for "there is none", which GitHub says with a 404. */
async function get(path: string, fetcher: typeof fetch): Promise<unknown> {
  const response = await fetcher(`${API}${path}`, {
    // Not `no-store`: the CMS server keeps the pages it has made, and Next
    // refuses to make one like that from an answer that may not be kept.
    next: { revalidate: REMEMBER_MS / 1000 },
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'site-build' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  return response.json();
}

function toRelease(value: unknown): Release | null {
  if (!isObject(value) || value.draft === true) return null;
  const { tag_name: tag, published_at: date, html_url: url } = value;
  if (typeof tag !== 'string' || typeof date !== 'string' || typeof url !== 'string') return null;
  if (Number.isNaN(Date.parse(date)) || !url.startsWith('https://github.com/')) return null;
  return { name: tag, date, url, isPreRelease: value.prerelease === true };
}

/** Throws if GitHub can't be reached, or doesn't know the repository. */
export async function readGitHubFacts(repository: string, fetcher: typeof fetch = fetch): Promise<GitHubFacts> {
  const path = repository.split('/').map(encodeURIComponent).join('/');
  const about = await get(path, fetcher);
  if (!isObject(about)) throw new Error('GitHub has no public repository by that name');
  // GitHub's own "latest" leaves pre-releases out, so without one, look for those.
  let release = toRelease(await get(`${path}/releases/latest`, fetcher));
  if (!release) {
    const all = await get(`${path}/releases?per_page=10`, fetcher);
    release = Array.isArray(all) ? (all.map(toRelease).find((one) => one !== null) ?? null) : null;
  }
  const license = isObject(about.license) ? about.license.spdx_id : null;
  return {
    release,
    // GitHub's word for a license file it doesn't recognize.
    license: typeof license === 'string' && license !== 'NOASSERTION' ? license : null,
    readAt: new Date().toISOString(),
  };
}

/**
 * For a site update: every published project's facts, and the projects that
 * GitHub didn't answer for.
 */
export async function readFactsFor(
  projects: readonly { id: number | string; name: string; repository?: string | null }[],
  fetcher: typeof fetch = fetch,
): Promise<{ facts: FactsByRepository; unread: { id: string; title: string }[] }> {
  const facts: FactsByRepository = {};
  const unread: { id: string; title: string }[] = [];
  await Promise.all(
    projects.map(async ({ id, name, repository }) => {
      const wanted = repository?.trim();
      if (!wanted) return;
      try {
        facts[wanted] = await readGitHubFacts(wanted, fetcher);
      } catch {
        unread.push({ id: String(id), title: name });
      }
    }),
  );
  return { facts, unread };
}

const remembered = new Map<string, { until: number; facts: Promise<GitHubFacts | null> }>();

function ask(repository: string): Promise<GitHubFacts | null> {
  const known = remembered.get(repository);
  if (known && known.until > Date.now()) return known.facts;
  // A failure is remembered too, so a preview doesn't wait for it on every save.
  const facts = readGitHubFacts(repository).catch(() => null);
  remembered.set(repository, { until: Date.now() + REMEMBER_MS, facts });
  return facts;
}

export async function gitHubFacts(repository: string): Promise<GitHubFacts | null> {
  if (process.env.STATIC_EXPORT !== '1') return ask(repository);
  const handedOver = JSON.parse(process.env[FACTS_ENV] ?? '{}') as FactsByRepository;
  return handedOver[repository] ?? null;
}
