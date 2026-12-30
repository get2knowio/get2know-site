/**
 * deploy-static.ts (US3 / FR-005, FR-014) — AWS SDK edition.
 *
 * Publishes the static export in `out/` to a STATIC (WEB) AWS Amplify app using
 * the AWS SDK directly (no `aws` CLI or `zip` binary in the image). Runs in the
 * homelab after `build:static`; AWS never reaches the CMS.
 *
 * Flow (Amplify per-file manual deploy):
 *   1. Mirror out/ to the S3 ingest bucket (audit trail / artifact store),
 *      then prune whatever the export no longer emits so the bucket tracks
 *      out/ instead of accumulating stale files indefinitely.
 *   2. create-deployment with a fileMap (path -> md5). Amplify returns presigned
 *      PUT URLs only for files whose hash changed (incremental after the first).
 *   3. PUT each returned file to its presigned URL (bounded concurrency).
 *   4. update-app — push the redirect rules, including one trailing-slash 301
 *      per exported page (see syncCustomRules). Done BEFORE the swap so the
 *      rules are already live when the new content lands.
 *   5. start-deployment — Amplify swaps the live CDN atomically (SC-008) —
 *      then wait until it has, so the CMS knows what is really live.
 *
 * Credentials + region come from the standard AWS_* env via the SDK's default
 * provider chain (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_REGION).
 * Env: DEPLOY_S3_BUCKET, AMPLIFY_APP_ID, AMPLIFY_BRANCH_NAME, AWS_REGION.
 */
import { createHash } from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { readdir } from 'fs/promises';
import {
  AmplifyClient,
  CreateDeploymentCommand,
  GetJobCommand,
  StartDeploymentCommand,
  UpdateAppCommand,
} from '@aws-sdk/client-amplify';
import {
  S3Client,
  PutObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3';

import {
  type CustomRule,
  type RuleTemplateEntry,
  expandCustomRules,
} from '@/lib/build/amplify-rules';
import { waitUntilLive } from '@/lib/build/amplify-job';
import { deleteBatches, staleKeys } from '@/lib/build/s3-mirror';
import { EXIT_LIVE_WITH_WARNING, readReport } from '@/lib/site-update/report';
import { updatesAreOff } from '@/lib/site-update/switch';

const filename = fileURLToPath(import.meta.url);
const appRoot = path.resolve(path.dirname(filename), '..');
const outDir = path.join(appRoot, 'out');
/** Repo root — `deploy/` ships in the image (Dockerfile `COPY . .`). */
const redirectsFile = path.resolve(appRoot, '..', '..', 'deploy', 'amplify-redirects.json');

const UPLOAD_CONCURRENCY = 16;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.pdf': 'application/pdf',
};

function contentType(file: string): string {
  return CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`[deploy] missing required env: ${name}`);
    process.exit(1);
  }
  return value;
}

// Nothing else talks to AWS, so this holds even when it is run by hand.
if (updatesAreOff()) {
  console.error('[deploy] updates to the live site are switched off (DISABLE_PUBLISH_PIPELINE=1), so nothing is sent.');
  process.exit(1);
}

const bucket = required('DEPLOY_S3_BUCKET');
const appId = required('AMPLIFY_APP_ID');
const branch = process.env.AMPLIFY_BRANCH_NAME || 'main';
const region = process.env.AWS_REGION || 'us-east-1';

/** Recursively list every file under `dir` (absolute paths). */
async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => {
      const abs = path.join(dir, e.name);
      return e.isDirectory() ? walk(abs) : Promise.resolve([abs]);
    }),
  );
  return files.flat();
}

/** Run `fn` over `items` with at most `limit` in flight. */
async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await fn(items[index]!);
    }
  });
  await Promise.all(workers);
}

/** out/-relative Amplify key: POSIX, leading slash (e.g. "/blog/x/index.html"). */
function amplifyKey(abs: string): string {
  return '/' + path.relative(outDir, abs).split(path.sep).join('/');
}

/**
 * Delete everything in the ingest bucket that the current export does not
 * contain, so the bucket mirrors `out/` rather than accumulating forever.
 *
 * Non-fatal by design: the bucket is an audit trail, not the thing visitors
 * hit, so a prune failure must not stop a publish. It is still logged.
 */
async function pruneIngestBucket(s3: S3Client, exportKeys: string[]): Promise<void> {
  try {
    const bucketKeys: string[] = [];
    let token: string | undefined;
    do {
      const page = await s3.send(
        new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token }),
      );
      for (const obj of page.Contents ?? []) {
        if (obj.Key) bucketKeys.push(obj.Key);
      }
      token = page.NextContinuationToken;
    } while (token);

    const stale = staleKeys(bucketKeys, exportKeys);
    if (stale.length === 0) {
      console.log('[deploy] ingest bucket already mirrors out/ — nothing to prune');
      return;
    }

    console.log(`[deploy] pruning ${stale.length} stale object(s) from s3://${bucket}`);
    for (const batch of deleteBatches(stale)) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
        }),
      );
    }
  } catch (err) {
    console.error('[deploy] ingest-bucket prune failed (non-fatal, publish continues):', err);
  }
}

/**
 * Push the rule set to the Amplify app: the committed template from
 * deploy/amplify-redirects.json with its `_generated` slot expanded into one
 * trailing-slash 301 per exported page (see lib/build/amplify-rules).
 *
 * Deliberately NOT silent on failure: the bug this mechanism replaces was a
 * redirect rule that had been invalid — and therefore absent — for months
 * without anyone noticing, because nothing ever asserted that it applied.
 */
async function syncCustomRules(
  amplify: AmplifyClient,
  appId: string,
  files: string[],
  withdrawn: readonly string[],
): Promise<CustomRule[]> {
  const template = JSON.parse(await readFile(redirectsFile, 'utf8')) as RuleTemplateEntry[];
  const rules = expandCustomRules(template, files.map(amplifyKey), withdrawn);
  const generated = rules.filter((r) => r.status === '301' && r.source === `${r.target}/`).length;
  console.log(`[deploy] update-app: ${rules.length} rules (${generated} trailing-slash, ${rules.filter((r) => r.status === '302').length} forwards)`);
  await amplify.send(new UpdateAppCommand({ appId, customRules: rules }));
  return rules;
}

async function main(): Promise<void> {
  // Only a site that passed the check may leave (spec 014, FR-008 and FR-011).
  const report = readReport(appRoot);
  if (!report || report.findings.length > 0) {
    console.error('[deploy] this site has not passed the check — run `build:static` first');
    process.exit(1);
  }

  const files = await walk(outDir).catch(() => [] as string[]);
  if (files.length === 0) {
    console.error('[deploy] out/ is empty or missing — run `build:static` first');
    process.exit(1);
  }

  // 1. Mirror the export to S3 (keeps a copy of every published build).
  const s3 = new S3Client({ region });
  const bucketKey = (abs: string): string => path.relative(outDir, abs).split(path.sep).join('/');
  console.log(`[deploy] mirroring ${files.length} files -> s3://${bucket}`);
  await mapLimit(files, UPLOAD_CONCURRENCY, async (abs) => {
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: bucketKey(abs),
        Body: await readFile(abs),
        ContentType: contentType(abs),
      }),
    );
  });

  // 1b. Prune whatever the export no longer emits, so the bucket mirrors out/
  //     instead of accumulating. Uploads happen first: a prune that ran before
  //     the upload would leave a window with neither copy.
  await pruneIngestBucket(s3, files.map(bucketKey));

  // 2. Register a deployment with a per-file hash map.
  const amplify = new AmplifyClient({ region });
  const fileMap: Record<string, string> = {};
  await mapLimit(files, UPLOAD_CONCURRENCY, async (abs) => {
    fileMap[amplifyKey(abs)] = createHash('md5').update(await readFile(abs)).digest('hex');
  });

  console.log('[deploy] create-deployment');
  const created = await amplify.send(
    new CreateDeploymentCommand({ appId, branchName: branch, fileMap }),
  );
  const jobId = created.jobId;
  const uploadUrls = created.fileUploadUrls ?? {};
  if (!jobId) {
    console.error('[deploy] create-deployment returned no jobId');
    process.exit(1);
  }

  // 3. Upload the files Amplify asked for (changed since the last deployment).
  const changed = Object.keys(uploadUrls);
  console.log(`[deploy] uploading ${changed.length}/${files.length} changed files`);
  await mapLimit(changed, UPLOAD_CONCURRENCY, async (key) => {
    const url = uploadUrls[key];
    if (!url) throw new Error(`no upload URL for ${key}`);
    const abs = path.join(outDir, key.replace(/^\//, ''));
    const res = await fetch(url, { method: 'PUT', body: await readFile(abs) });
    if (!res.ok) {
      throw new Error(`upload ${key} failed: ${res.status} ${res.statusText}`);
    }
  });

  // 4. Push the redirect rules before the swap, so they are already live when
  //    the new content lands. A rule failure must not strand the content deploy
  //    — the site is more important than URL normalization — so record it and
  //    surface it after the swap instead of aborting here.
  let rulesError: unknown = null;
  try {
    await syncCustomRules(amplify, appId, files, report.withdrawn);
  } catch (err) {
    rulesError = err;
    console.error('[deploy] update-app FAILED — redirect rules are now stale:', err);
  }

  // 5. Start the deployment — Amplify swaps the live CDN atomically (SC-008).
  console.log(`[deploy] start-deployment job ${jobId}`);
  await amplify.send(new StartDeploymentCommand({ appId, branchName: branch, jobId }));
  await waitUntilLive({
    status: async () => {
      const { job } = await amplify.send(new GetJobCommand({ appId, branchName: branch, jobId }));
      return job?.summary?.status;
    },
  });
  console.log('[deploy] done — the update is live (SC-006).');

  if (rulesError) {
    console.error(
      '[deploy] content published, but the redirect rules did NOT update. ' +
        'Trailing-slash URLs and/or 404 handling are stale. Re-run deploy-static, ' +
        'or apply deploy/amplify-redirects.json by hand.',
    );
    process.exit(EXIT_LIVE_WITH_WARNING);
  }
}

main().catch((err) => {
  console.error('[deploy] failed; live site left on prior version:', err);
  process.exit(1);
});
