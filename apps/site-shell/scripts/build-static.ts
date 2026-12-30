/**
 * build-static.ts (T030) — produce the static public export for Amplify.
 *
 * Next's `output: 'export'` is global, but the `(payload)` route group (admin +
 * REST/GraphQL API) is server-only and cannot be statically exported — it pulls
 * in the Payload admin bundle (sass, @floating-ui, drizzle-kit/@libsql, esbuild)
 * which Turbopack can't emit to `out/`. The homelab keeps running the full
 * server (`next start`) for `/admin`; this build produces the public site only.
 *
 * The same is true of `app/(site)/preview/` — the CMS draft-preview routes are
 * `force-dynamic` (a draft must never be cached or, worse, prerendered into the
 * public site), which `output: 'export'` rejects outright.
 *
 * We temporarily relocate both outside the build for the duration of the build
 * so Next never tries to compile them, then always restore them — including on
 * error or Ctrl-C — so the working tree is never left mangled.
 *
 *   npm run -w apps/site-shell build:static
 */
import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';
import { cpSync, existsSync, renameSync, rmSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import type { Payload } from 'payload';

import { SERVER_DIST_DIR, STATIC_DIST_DIR } from '../lib/build/dist-dirs.mjs';
import {
  findOversizedMedia,
  formatKb,
  mediaDirTotals,
  oversizedMediaMessage,
  pruneUnusedMedia,
  recompressOversizedMedia,
} from '../lib/build/prune-export-media';
import { removePrivateArtwork } from '../lib/build/private-artwork';
import { publishArtwork } from '../lib/build/public-artwork';
import { writeShareImages } from '../lib/build/share-images';
import { PRIVATE_ARTWORK_DIR } from '../lib/cms/private-artwork.mjs';
import { artworkOf } from '../lib/cms/public-artwork';
import { postShareImage } from '../lib/cms/share-image';
import { FACTS_ENV, readFactsFor, type FactsByRepository } from '../lib/projects/github';
import { checkSite } from '../lib/site-update/check';
import {
  filesUsedBy,
  readPublishedEntries,
  readSiteContent,
  readWithdrawnProjects,
  SITE_COLLECTIONS,
} from '../lib/site-update/content';
import { clearReport, EXIT_STOPPED, writeReport } from '../lib/site-update/report';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function anyPublished(cms: Payload, collection: 'posts' | 'projects'): Promise<boolean> {
  const { totalDocs } = await cms.count({ collection, where: { _status: { equals: 'published' } } });
  return totalDocs > 0;
}

// What the export must not build, each stashed at a sibling path for the build.
const stashedRoutes = [
  { label: '(payload) admin group', dir: path.join(appRoot, 'app', '(payload)'), stash: path.join(appRoot, '.payload-group.stashed') },
  { label: 'draft-preview routes', dir: path.join(appRoot, 'app', '(site)', 'preview'), stash: path.join(appRoot, '.preview-routes.stashed') },
  {
    label: 'unpublished About page',
    dir: path.join(appRoot, 'app', '(site)', 'about'),
    stash: path.join(appRoot, '.about-route.stashed'),
    // The export has a file for every page it knows, so a page that isn't
    // published has to be unknown to it (spec 019, FR-020).
    isNeeded: async (cms: Payload) => (await cms.findGlobal({ slug: 'about', depth: 0 }))._status === 'published',
  },
  // Next refuses to export a route that has no page at all to make.
  {
    label: 'post page (there are no posts)',
    dir: path.join(appRoot, 'app', '(site)', 'blog', '[slug]'),
    stash: path.join(appRoot, '.post-route.stashed'),
    isNeeded: (cms: Payload) => anyPublished(cms, 'posts'),
  },
  {
    label: 'project page (there are no projects)',
    dir: path.join(appRoot, 'app', '(site)', 'projects', '[slug]'),
    stash: path.join(appRoot, '.project-route.stashed'),
    isNeeded: (cms: Payload) => anyPublished(cms, 'projects'),
  },
  // Next rewrites tsconfig.json's `include` to cover `<distDir>/types/**/*.ts`,
  // and never drops the entry a previous build added. So after a server build
  // the static build still type-checks `.next-server/types/`, whose generated
  // validator.ts does `import("../../app/(payload)/admin/[[...segments]]/page.js")`
  // — a route we just stashed. Without this the export dies with "Cannot find
  // module '../../app/(payload)/admin/[[...segments]]/page.js'". Stash it too,
  // and restore it after, so the server's type artifacts survive a publish.
  { label: 'server type artifacts', dir: path.join(appRoot, SERVER_DIST_DIR, 'types'), stash: path.join(appRoot, '.next-server-types.stashed') },
] as const;
const distDir = path.join(appRoot, STATIC_DIST_DIR);
const outDir = path.join(appRoot, 'out');

/**
 * Ceiling on `next build`. A healthy export is ~4 minutes; this is generous
 * enough that a slow homelab never trips it, and short enough that a wedge is
 * over well inside the publish hook's own (longer) watchdog. Tunable so an
 * operator can widen it without rebuilding the image; a bad value falls back
 * rather than silently disabling the bound.
 */
const parsedBuildTimeout = Number(process.env.NEXT_BUILD_TIMEOUT_MS);
const NEXT_BUILD_TIMEOUT_MS =
  Number.isFinite(parsedBuildTimeout) && parsedBuildTimeout > 0
    ? Math.floor(parsedBuildTimeout)
    : 15 * 60_000;

/** Human-readable ceiling, so a sub-minute test value doesn't print "0 minutes". */
const formatTimeout = (ms: number): string =>
  ms < 90_000 ? `${Math.round(ms / 1000)} seconds` : `${Math.round(ms / 60_000)} minutes`;

const movedAway = new Set<string>();

/**
 * Move a directory, tolerating overlayfs. In a container `app/(payload)` lives
 * in the image's read-only lower layer, and overlayfs can't rename() a
 * lower-layer directory (EXDEV) — fall back to a recursive copy + delete.
 */
function moveDir(src: string, dest: string): void {
  try {
    renameSync(src, dest);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EXDEV') throw err;
    cpSync(src, dest, { recursive: true });
    rmSync(src, { recursive: true, force: true });
  }
}

function restore(): void {
  for (const { dir, stash } of stashedRoutes) {
    if (!movedAway.has(stash)) continue;
    // `dir` can still exist when moveDir died between the copy and the delete;
    // the stash is then a redundant copy, so drop it rather than clobbering.
    if (existsSync(stash)) {
      if (existsSync(dir)) rmSync(stash, { recursive: true, force: true });
      else moveDir(stash, dir);
    }
    movedAway.delete(stash);
  }
}

/**
 * Recover from a build that died mid-stash (SIGKILL, container restart, a
 * failed delete). Publishing runs unattended from the CMS's afterChange hook,
 * so a half-stashed tree must self-heal — otherwise every later publish fails
 * on a leftover stash and the site silently stops updating.
 */
function recoverLeftovers(): void {
  for (const { label, dir, stash } of stashedRoutes) {
    if (!existsSync(stash)) continue;
    if (existsSync(dir)) {
      rmSync(stash, { recursive: true, force: true });
      console.log(`build:static — discarded a leftover ${label} stash copy.`);
    } else {
      moveDir(stash, dir);
      console.log(`build:static — restored ${label} from an interrupted build.`);
    }
  }
}

/** The running `next build`, so a signal to us can be passed on to it. */
let nextBuild: ChildProcess | null = null;

/**
 * Signal `next build` AND the page-data workers it forked, which is why the
 * child gets its own process group: SIGKILLing the parent alone would leave a
 * pool of idle jest-worker children behind with nobody left to reap them.
 */
function signalBuildTree(signal: NodeJS.Signals): void {
  const pid = nextBuild?.pid;
  if (!pid) return;
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      // Already gone.
    }
  }
}

// Restore on unexpected termination so the route trees are never lost. The
// build is in its own process group now, so it no longer receives the
// terminal's Ctrl-C on our behalf — pass it on explicitly.
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    signalBuildTree(sig);
    restore();
    process.exit(1);
  });
}

/**
 * Run `next build` under a hard ceiling (#64).
 *
 * `next build` has no timeout over its "Collecting page data" phase and has
 * hung there indefinitely — 56 hours on one occasion, at zero CPU, holding
 * `.next/lock` so every LATER build failed too. So: SIGTERM the group first, to
 * give Next a chance to tear its workers down cleanly, then SIGKILL. Either way
 * we return normally, so the caller still runs restore() and puts the stashed
 * route trees back. The publish hook's watchdog (#63) is the outer backstop.
 */
function runNextBuild(facts: FactsByRepository): Promise<{ status: number | null; timedOut: boolean }> {
  return new Promise((resolve) => {
    const child = spawn('next', ['build'], {
      cwd: appRoot,
      stdio: 'inherit',
      env: { ...process.env, STATIC_EXPORT: '1', [FACTS_ENV]: JSON.stringify(facts) },
      detached: true,
    });
    nextBuild = child;

    let timedOut = false;
    let settled = false;
    let escalation: NodeJS.Timeout | undefined;

    const settle = (status: number | null): void => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      if (escalation) clearTimeout(escalation);
      nextBuild = null;
      resolve({ status, timedOut });
    };

    const watchdog = setTimeout(() => {
      timedOut = true;
      console.error(
        `build:static — next build exceeded ${formatTimeout(NEXT_BUILD_TIMEOUT_MS)} ` +
          `(issue #64); terminating the build and its workers.`,
      );
      signalBuildTree('SIGTERM');
      escalation = setTimeout(() => {
        console.error('build:static — next build ignored SIGTERM; sending SIGKILL.');
        signalBuildTree('SIGKILL');
        // Settle regardless: an unkillable build must not hold the publish
        // pipeline open, and the stashes still need restoring.
        settle(null);
      }, 30_000);
    }, NEXT_BUILD_TIMEOUT_MS);

    child.on('error', (err) => {
      console.error('build:static — could not run next build:', err);
      settle(1);
    });
    child.on('exit', (code) => settle(code));
  });
}

/**
 * This process's own connection to the CMS, to record what the site is built
 * from and to check the result (spec 014).
 */
async function openCms(): Promise<Payload> {
  // Anything but production makes Payload push its schema to the database.
  Object.assign(process.env, { NODE_ENV: 'production' });
  const [{ getPayload }, { default: config }] = await Promise.all([
    import('payload'),
    import('../payload.config'),
  ]);
  return getPayload({ config, disableOnInit: true });
}

/** Does any published page use an uploaded image? */
async function publishedImagesExist(cms: Payload): Promise<boolean> {
  for (const collection of SITE_COLLECTIONS) {
    // Merch pages aren't built from the CMS, so its images may go unused.
    if (collection === 'merch') continue;
    const { docs } = await cms.find({
      collection,
      depth: 1,
      pagination: false,
      where: { _status: { equals: 'published' } },
    });
    if ([...filesUsedBy(docs).values()].some((file) => file.source === 'media')) return true;
  }
  return false;
}

try {
  recoverLeftovers();

  // The deploy step refuses to run without a fresh report, so an update that
  // stops anywhere below can't be sent by hand either.
  clearReport(appRoot);
  const cms = await openCms();
  const entries = await readPublishedEntries(cms);

  // Before the pages are made, so that each one says the same, and GitHub is
  // asked once. An update never waits for it long, or stops because of it.
  const { docs: withRepository } = await cms.find({
    collection: 'projects',
    depth: 0,
    pagination: false,
    where: { _status: { equals: 'published' } },
  });
  const { facts, unread } = await readFactsFor(withRepository);
  if (unread.length > 0) {
    console.warn(`build:static — GitHub didn't answer for ${unread.length} project(s); their pages go without those facts.`);
  }

  for (const route of stashedRoutes) {
    const { label, dir, stash } = route;
    if (!existsSync(dir) || ('isNeeded' in route && (await route.isNeeded(cms)))) continue;
    // Marked before the move, not after: a moveDir that fails partway must
    // still be undone by restore().
    movedAway.add(stash);
    moveDir(dir, stash);
    console.log(`build:static — ${label} stashed for the static export.`);
  }

  const result = await runNextBuild(facts);

  restore();

  if (result.timedOut) {
    console.error(
      'build:static — the build was killed on timeout; the stashed route trees have been ' +
        'restored and the live site is unchanged.',
    );
    process.exit(1);
  }

  // `output: 'export'` with a custom distDir writes the static site INTO that
  // distDir (not out/). Normalize it to out/ so deploy-static finds the export.
  if (result.status === 0 && existsSync(distDir)) {
    rmSync(outDir, { recursive: true, force: true });
    moveDir(distDir, outDir);
    console.log(`build:static — export normalized to ${path.relative(appRoot, outDir)}/`);

    // Artwork may belong to a project that hasn't been announced (spec 013, FR-004).
    const artwork = removePrivateArtwork(outDir);
    if (artwork > 0) {
      console.log(`build:static — kept ${artwork} private artwork file(s) out of the export.`);
    }
    const mediaDir = process.env.PAYLOAD_MEDIA_DIR ?? path.join(appRoot, 'public', 'media');
    const { docs: publishedProjects } = await cms.find({
      collection: 'projects',
      depth: 1,
      pagination: false,
      where: { _status: { equals: 'published' } },
    });
    const shown = await publishArtwork(
      outDir,
      path.join(mediaDir, PRIVATE_ARTWORK_DIR),
      artworkOf(publishedProjects),
    );
    if (shown.length > 0) console.log(`build:static — wrote ${shown.length} artwork file(s) for the site.`);

    // Success path only, and deliberately after the move to out/ — processing
    // the scratch distDir would leave a half-processed tree behind if the move
    // then failed. Three ordered steps: prune → recompress → assert (issue #58).
    //
    // This runs unattended from the CMS publish hook, so every step narrates
    // itself: the build log is the only forensic record of what happened to the
    // bytes between `next build` and the Amplify upload.
    const before = mediaDirTotals(outDir);
    console.log(
      `build:static — out/media before optimization: ${before.files} file(s), ${formatKb(before.bytes)}.`,
    );

    // 1. Next copies public/media into the export verbatim; keep only what a
    //    published page uses (spec 014, FR-001).
    const pruned = pruneUnusedMedia(outDir, await publishedImagesExist(cms));
    if (pruned) {
      console.log(
        `build:static — pruned ${pruned.removed.length} unused image(s) from out/media ` +
          `(${formatKb(pruned.removedBytes)} saved); ${pruned.kept.length} file(s) kept, ` +
          `${formatKb(pruned.keptBytes)}.`,
      );
    }

    // 2. Re-encode whatever is still oversized, in place. Survivors are
    //    referenced variants, so the filename and format must not change.
    const recompressed = await recompressOversizedMedia(outDir);
    for (const attempt of recompressed.attempts) {
      console.log(
        attempt.applied
          ? `build:static — recompressed ${attempt.filename}: ${formatKb(attempt.before)} → ${formatKb(attempt.after)}.`
          : `build:static — left ${attempt.filename} at ${formatKb(attempt.after)}: ${attempt.note ?? 'no reason recorded'}`,
      );
    }
    if (recompressed.attempts.length > 0) {
      console.log(
        `build:static — recompressed ${recompressed.attempts.filter((a) => a.applied).length}` +
          ` of ${recompressed.attempts.length} oversized file(s), ${formatKb(recompressed.savedBytes)} saved.`,
      );
    }

    const after = mediaDirTotals(outDir);
    console.log(
      `build:static — out/media after optimization: ${after.files} file(s), ${formatKb(after.bytes)} ` +
        `(was ${before.files} file(s), ${formatKb(before.bytes)}).`,
    );

    // 3. Tripwire, not cleanup: by here the prune and recompression have both
    //    had their turn, so this should never fire. If it does, the export would
    //    ship megabytes per page — fail rather than deploy it. Throwing (instead
    //    of exiting here) routes through the same catch as any other build
    //    failure, and a non-zero exit is what stops the publish hook from running
    //    deploy-static — the live site simply stays on the prior version.
    const oversized = findOversizedMedia(outDir);
    if (oversized.length > 0) {
      throw new Error(oversizedMediaMessage(oversized, undefined, recompressed.attempts));
    }

    const { docs: publishedPosts } = await cms.find({
      collection: 'posts',
      depth: 1,
      pagination: false,
      where: { _status: { equals: 'published' } },
    });
    const shared = await writeShareImages(outDir, mediaDir, publishedPosts.flatMap((post) => postShareImage(post) ?? []));
    if (shared.length > 0) console.log(`build:static — wrote ${shared.length} sharing picture(s) for posts.`);

    // Last, over the files exactly as they would be sent: nothing about a
    // project that hasn't been announced may be in them (spec 014). The CMS is
    // read again, because something may have been taken down during the build.
    const checkStarted = Date.now();
    const findings = checkSite(outDir, await readSiteContent(cms, mediaDir));
    const seconds = ((Date.now() - checkStarted) / 1000).toFixed(1);
    writeReport(appRoot, { entries, findings, withdrawn: await readWithdrawnProjects(cms), unread });
    if (findings.length > 0) {
      // No names here: the log can be read by people the dashboard can't (FR-021).
      console.error(
        `build:static — stopped: the finished site shows ${findings.length} thing(s) that are not public ` +
          `(checked in ${seconds}s). The live site is unchanged; the CMS dashboard says what and where.`,
      );
      rmSync(outDir, { recursive: true, force: true });
      process.exit(EXIT_STOPPED);
    }
    console.log(`build:static — nothing unannounced in the finished site (checked in ${seconds}s).`);
  }

  process.exit(result.status ?? 1);
} catch (err) {
  restore();
  // An export that didn't get through every step above must not be sent.
  rmSync(outDir, { recursive: true, force: true });
  console.error('build:static failed:', err);
  process.exit(1);
}
