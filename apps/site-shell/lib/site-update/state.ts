/**
 * Whether the live site matches the CMS (spec 014, FR-015 to FR-020).
 *
 * The state is kept in the database, so a restart loses neither a waiting
 * update nor the record of what is live. Everything here is pure; store.ts
 * reads and writes it.
 */
import type { BuildReport, Finding, LiveEntry, UnreadRepository } from './types';

export type RunOutcome = 'live' | 'stopped' | 'failed';

export interface LastRun {
  outcome: RunOutcome;
  /** The step that ended the run. */
  step: string;
  detail?: string;
  startedAt: string;
  finishedAt: string;
  findings: Finding[];
  /** Not in what older versions stored. */
  unread?: UnreadRepository[];
}

export interface SiteState {
  /** An update is owed and hasn't started. */
  waitingSince: string | null;
  /** An update is under way. Still set after a restart if it was cut off. */
  runningSince: string | null;
  lastRun: LastRun | null;
  lastLiveAt: string | null;
  /** What the last update put on the site. Null until this version has done one. */
  live: LiveEntry[] | null;
  /** Posts to share once they are on the site. */
  toShare: string[];
  /** Posts that were shared, or were already public when this was installed. */
  shared: string[];
}

export const EMPTY_STATE: SiteState = {
  waitingSince: null,
  runningSince: null,
  lastRun: null,
  lastLiveAt: null,
  live: null,
  toShare: [],
  shared: [],
};

/** Accept what is stored, filling in anything an older version didn't write. */
export function parseState(value: unknown): SiteState {
  return value && typeof value === 'object' ? { ...EMPTY_STATE, ...(value as Partial<SiteState>) } : EMPTY_STATE;
}

export const wanted = (state: SiteState, at: string): SiteState => ({
  ...state,
  waitingSince: state.waitingSince ?? at,
});

export const started = (state: SiteState, at: string): SiteState => ({
  ...state,
  waitingSince: null,
  runningSince: at,
});

export function finished(
  state: SiteState,
  run: { outcome: RunOutcome; step: string; detail?: string; at: string; report: BuildReport | null },
): SiteState {
  const { outcome, step, detail, at, report } = run;
  const next: SiteState = {
    ...state,
    runningSince: null,
    lastRun: {
      outcome,
      step,
      ...(detail ? { detail } : {}),
      startedAt: state.runningSince ?? at,
      finishedAt: at,
      findings: outcome === 'stopped' ? (report?.findings ?? []) : [],
      unread: outcome === 'live' ? (report?.unread ?? []) : [],
    },
  };
  return outcome === 'live' ? { ...next, lastLiveAt: at, live: report?.entries ?? next.live } : next;
}

/** After a restart: was an update waiting, or cut off halfway? */
export const isOwed = (state: SiteState): boolean =>
  state.waitingSince !== null || state.runningSince !== null;

/** Share a post after it reaches the site, unless it was shared before. */
export const shareLater = (state: SiteState, postId: string): SiteState =>
  state.shared.includes(postId) || state.toShare.includes(postId)
    ? state
    : { ...state, toShare: [...state.toShare, postId] };

export const dontShare = (state: SiteState, postId: string): SiteState => ({
  ...state,
  toShare: state.toShare.filter((id) => id !== postId),
});

/** The posts that just became shareable, and the state with them marked as shared. */
export function takeShares(state: SiteState): { posts: string[]; state: SiteState } {
  const liveIds = new Set((state.live ?? []).filter((e) => e.collection === 'posts').map((e) => e.id));
  const posts = state.toShare.filter((id) => liveIds.has(id));
  if (posts.length === 0) return { posts, state };
  return {
    posts,
    state: {
      ...state,
      toShare: state.toShare.filter((id) => !liveIds.has(id)),
      shared: [...state.shared, ...posts],
    },
  };
}

export interface Difference {
  /** Taken down in the CMS, but still on the live site (FR-019). */
  stillLive: LiveEntry[];
  /** Published, but the live site has no copy or an older one. */
  notLiveYet: LiveEntry[];
}

const keyOf = (entry: LiveEntry): string => `${entry.collection}:${entry.id}`;

/** Compare what the last update put live with what is published now. */
export function differences(live: LiveEntry[], published: LiveEntry[]): Difference {
  const publishedKeys = new Set(published.map(keyOf));
  const liveByKey = new Map(live.map((entry) => [keyOf(entry), entry]));
  return {
    stillLive: live.filter((entry) => !publishedKeys.has(keyOf(entry))),
    notLiveYet: published.filter((entry) => liveByKey.get(keyOf(entry))?.updatedAt !== entry.updatedAt),
  };
}

export type SiteStanding =
  | 'matches'
  | 'waiting'
  | 'running'
  | 'stopped'
  | 'failed'
  /** Out of date with no update on its way. */
  | 'behind'
  /** Nothing recorded yet, just after this version was installed. */
  | 'unknown';

export interface SiteReport {
  standing: SiteStanding;
  lastLiveAt: string | null;
  lastRun: LastRun | null;
  stillLive: LiveEntry[];
  notLiveYet: LiveEntry[];
}

export function describeSite(state: SiteState, published: LiveEntry[]): SiteReport {
  const diff = state.live ? differences(state.live, published) : { stillLive: [], notLiveYet: [] };
  const last = state.lastRun?.outcome;
  let standing: SiteStanding;
  if (state.runningSince) standing = 'running';
  else if (state.waitingSince) standing = 'waiting';
  else if (last === 'stopped' || last === 'failed') standing = last;
  else if (!state.live) standing = 'unknown';
  else standing = diff.stillLive.length + diff.notLiveYet.length > 0 ? 'behind' : 'matches';
  return { standing, lastLiveAt: state.lastLiveAt, lastRun: state.lastRun, ...diff };
}
