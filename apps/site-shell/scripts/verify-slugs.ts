/**
 * verify-slugs.ts (T053 / SC-002 / FR-006) — URL-preservation gate.
 *
 * Compares the slugs of imported CMS posts against the canonical slug manifest
 * (`specs/004-preserve-slugs/slug-manifest.json`). Every manifested URL MUST
 * resolve to a published post with the same slug, or the command exits non-zero
 * so a release is blocked before any historic blog URL can break.
 *
 * Posts present in the CMS but absent from the manifest are reported as `new`
 * (informational — new content legitimately adds URLs) and do NOT fail the run.
 *
 * Run on a Payload-supported runtime against the CMS Postgres:
 *   npm run -w apps/site-shell verify-slugs
 */
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { getPublishedPosts } from '../lib/cms/posts';

const filename = fileURLToPath(import.meta.url);
const appRoot = path.resolve(path.dirname(filename), '..');
const repoRoot = path.resolve(appRoot, '..', '..');
const manifestPath = path.join(repoRoot, 'specs', '004-preserve-slugs', 'slug-manifest.json');

interface SlugManifestEntry {
  relativePath: string;
  slug: string;
}

interface SlugManifest {
  version: string;
  generatedAt: string;
  entries: SlugManifestEntry[];
}

type VerificationStatus = 'match' | 'mismatch' | 'missing' | 'new';

interface VerificationDetail {
  relativePath: string;
  expectedSlug: string;
  actualSlug: string | null;
  status: VerificationStatus;
}

/** Strip leading/trailing slashes so `/foo/` and `foo` compare equal. */
function core(slug: string): string {
  return slug.replace(/^\/+/, '').replace(/\/+$/, '');
}

/** The canonical slug a manifest relative path should produce, e.g. `foo/index.md` → `foo`. */
function coreFromRelativePath(relativePath: string): string {
  return core(relativePath.replace(/\/index\.(md|mdx)$/i, ''));
}

async function main(): Promise<void> {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as SlugManifest;

  const posts = await getPublishedPosts();
  const cmsSlugs = new Set(posts.map((p) => core(p.slug)));
  const manifestCores = new Set<string>();

  const details: VerificationDetail[] = [];
  let matches = 0;
  let mismatches = 0;
  let missing = 0;

  for (const entry of manifest.entries) {
    const expected = core(entry.slug);
    manifestCores.add(expected);
    const derived = coreFromRelativePath(entry.relativePath);

    if (derived !== expected) {
      // The manifest is internally inconsistent (relativePath ≠ canonical slug).
      mismatches += 1;
      details.push({
        relativePath: entry.relativePath,
        expectedSlug: entry.slug,
        actualSlug: `/${derived}/`,
        status: 'mismatch',
      });
      continue;
    }

    if (cmsSlugs.has(expected)) {
      matches += 1;
      details.push({
        relativePath: entry.relativePath,
        expectedSlug: entry.slug,
        actualSlug: entry.slug,
        status: 'match',
      });
    } else {
      // A preserved URL has no corresponding published post — a broken link.
      missing += 1;
      details.push({
        relativePath: entry.relativePath,
        expectedSlug: entry.slug,
        actualSlug: null,
        status: 'missing',
      });
    }
  }

  // Published posts with no manifest entry: new URLs, informational only.
  const newSlugs = [...cmsSlugs].filter((s) => !manifestCores.has(s));

  console.log('Slug preservation report');
  console.log('─'.repeat(40));
  console.log(`  manifest entries : ${manifest.entries.length}`);
  console.log(`  published posts  : ${posts.length}`);
  console.log(`  matched          : ${matches}`);
  console.log(`  missing          : ${missing}`);
  console.log(`  mismatched       : ${mismatches}`);
  console.log(`  new (unmanifested): ${newSlugs.length}`);

  for (const d of details) {
    if (d.status === 'missing') {
      console.error(`  ✗ MISSING  ${d.expectedSlug} (${d.relativePath}) — no published post`);
    } else if (d.status === 'mismatch') {
      console.error(
        `  ✗ MISMATCH ${d.relativePath} → manifest ${d.expectedSlug} but path implies ${d.actualSlug ?? 'null'}`,
      );
    }
  }
  for (const s of newSlugs) {
    console.log(`  + new      /${s}/ (not in manifest)`);
  }

  if (missing > 0 || mismatches > 0) {
    console.error(`\nURL parity FAILED: ${missing} missing, ${mismatches} mismatched.`);
    process.exit(1);
  }
  console.log('\nURL parity OK: every manifested slug resolves to a published post.');
  process.exit(0);
}

main().catch((err: unknown) => {
  console.error('verify-slugs failed:', err);
  process.exit(1);
});
