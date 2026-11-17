/**
 * Worker settings for the static export (#64).
 *
 * `.mjs` so next.config.mjs can import it directly, and separate so the values
 * are assertable in a unit test — the whole of #64 was a config knob that did
 * not govern the phase everyone assumed it did, and that mistake must not be
 * repeatable by deleting a line that looks redundant.
 *
 * The export runs unattended inside the live CMS container. Each worker opens
 * its own Payload/Postgres client, so parallelism buys nothing here and has
 * twice cost everything: `next build` wedged in `Collecting page data` with the
 * coordinator and all 14 workers parked in `epoll_wait` at zero CPU, once for
 * 56 hours, holding `.next/lock` so every later build failed too.
 */

/**
 * The knob that ACTUALLY sizes the `Collecting page data` worker pool.
 *
 * Verified against next@16.2.6: `build/index.js` calls
 * `getNumberOfWorkers(config, totalPageCount)`, which reads
 * `experimental.cpus` (defaulting to `os.cpus().length`) and caps it at
 * `pageCount + 1`. It never consults `staticGenerationMinPagesPerWorker` —
 * that option is read only by `export/index.js`, i.e. the LATER
 * `Generating static pages` phase. Which is why 9 published documents spawned
 * 14 workers on a 16-thread host despite asking for one page-per-worker batch
 * of 1,000.
 */
export const STATIC_EXPORT_CPUS = 1;

/** Concurrency inside an export worker (`export/worker.js`). */
export const STATIC_GENERATION_MAX_CONCURRENCY = 1;

/** Batch size that decides how many export workers get used at all. */
export const STATIC_GENERATION_MIN_PAGES_PER_WORKER = 1_000;

/**
 * Per-page ceiling in `export/worker.js`. Note what it does NOT cover: the
 * `Collecting page data` phase has no timeout of its own in Next, which is how
 * a stall there became a 56-hour hang. scripts/build-static.ts puts a hard
 * ceiling on the whole `next build`, and the publish hook watchdogs that.
 */
export const STATIC_PAGE_GENERATION_TIMEOUT_SECONDS = 120;
