import {
  STATIC_EXPORT_CPUS,
  STATIC_GENERATION_MAX_CONCURRENCY,
  STATIC_GENERATION_MIN_PAGES_PER_WORKER,
} from '@/lib/build/static-export-workers.mjs';

/**
 * These guard a 2.5-day publish outage (#64), not a preference.
 *
 * The export config already asked for serialized rendering via
 * `staticGenerationMinPagesPerWorker: 1_000` — but next@16.2.6 reads that only
 * in `export/index.js`, the "Generating static pages" phase. The EARLIER
 * "Collecting page data" phase sizes its pool from `experimental.cpus` alone
 * (`build/index.js` → `getNumberOfWorkers`, capped at pageCount+1), so 9
 * published documents spawned 14 workers on a 16-thread host — and the build
 * wedged there twice, coordinator and workers all idle in `epoll_wait`, with no
 * timeout covering the phase.
 *
 * `cpus` therefore is not redundant with the options beside it. Deleting it
 * re-arms the hang.
 */
describe('static export worker settings', () => {
  it('pins the collect-page-data pool to a single worker', () => {
    expect(STATIC_EXPORT_CPUS).toBe(1);
  });

  it('keeps the generation phase serialized too', () => {
    expect(STATIC_GENERATION_MAX_CONCURRENCY).toBe(1);
    expect(STATIC_GENERATION_MIN_PAGES_PER_WORKER).toBeGreaterThanOrEqual(1_000);
  });
});
