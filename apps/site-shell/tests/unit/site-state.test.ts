/** @jest-environment node */
import {
  describeSite,
  differences,
  dontShare,
  EMPTY_STATE,
  finished,
  isOwed,
  parseState,
  shareLater,
  started,
  takeShares,
  wanted,
} from '@/lib/site-update/state';
import type { LiveEntry } from '@/lib/site-update/types';

const entry = (id: string, updatedAt = 'a', collection = 'posts'): LiveEntry => ({
  collection,
  id,
  title: `Entry ${id}`,
  updatedAt,
});

const live = (entries: LiveEntry[], state = EMPTY_STATE) =>
  finished(started(state, 't1'), {
    outcome: 'live',
    step: 'deploy-static',
    at: 't2',
    report: { entries, findings: [], withdrawn: [], unread: [] },
  });

describe('the record of the live site', () => {
  it('knows after a restart that an update was waiting or cut off', () => {
    expect(isOwed(EMPTY_STATE)).toBe(false);
    expect(isOwed(parseState(JSON.parse(JSON.stringify(wanted(EMPTY_STATE, 't0')))))).toBe(true);
    expect(isOwed(started(wanted(EMPTY_STATE, 't0'), 't1'))).toBe(true);
    expect(isOwed(live([]))).toBe(false);
  });

  it('still owes an update that was asked for while one was running', () => {
    const during = wanted(started(EMPTY_STATE, 't1'), 't2');
    const after = finished(during, { outcome: 'live', step: 'deploy-static', at: 't3', report: null });
    expect(isOwed(after)).toBe(true);
    expect(describeSite(after, []).standing).toBe('waiting');
  });

  it('fills in what an older or missing record leaves out', () => {
    expect(parseState(null)).toEqual(EMPTY_STATE);
    expect(parseState({ shared: ['1'] })).toEqual({ ...EMPTY_STATE, shared: ['1'] });
  });

  it('keeps the old picture of the live site when an update stops or fails', () => {
    const before = live([entry('1')]);
    const finding = { kind: 'name' as const, title: 'Lantern', places: [] };
    const stopped = finished(started(before, 't3'), {
      outcome: 'stopped',
      step: 'build:static',
      at: 't4',
      report: { entries: [], findings: [finding], withdrawn: [], unread: [{ id: '9', title: 'Tidepool' }] },
    });
    expect(stopped.live).toEqual([entry('1')]);
    expect(stopped.lastRun?.findings).toEqual([finding]);
    // The pages it is about never reached the site.
    expect(stopped.lastRun?.unread).toEqual([]);

    const report = describeSite(stopped, []);
    expect(report.standing).toBe('stopped');
    expect(report.stillLive).toEqual([entry('1')]);
  });

  it('compares the live site with what is published', () => {
    expect(differences([entry('1'), entry('2'), entry('3')], [entry('1'), entry('2', 'b'), entry('4')])).toEqual({
      stillLive: [entry('3')],
      notLiveYet: [entry('2', 'b'), entry('4')],
    });
  });

  it("doesn't claim a match before the first update, or when something is missing", () => {
    expect(describeSite(EMPTY_STATE, [entry('1')]).standing).toBe('unknown');
    expect(describeSite(live([entry('1')]), [entry('1')]).standing).toBe('matches');
    expect(describeSite(live([entry('1')]), [entry('1', 'b')]).standing).toBe('behind');
  });
});

describe('sharing a new post', () => {
  it('waits until the post is on the site, and happens once', () => {
    const asked = shareLater(EMPTY_STATE, '7');
    expect(takeShares(asked).posts).toEqual([]);

    const taken = takeShares(live([entry('7')], asked));
    expect(taken.posts).toEqual(['7']);
    expect(takeShares(taken.state).posts).toEqual([]);
    // Taken down and published again.
    expect(shareLater(taken.state, '7')).toBe(taken.state);
  });

  it('is forgotten when the post is taken down first', () => {
    const asked = dontShare(shareLater(EMPTY_STATE, '7'), '7');
    expect(takeShares(live([entry('7')], asked)).posts).toEqual([]);
  });
});
