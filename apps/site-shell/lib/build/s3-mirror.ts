/**
 * S3 ingest-bucket mirroring for the static publish (spec 012).
 *
 * `deploy-static` uploads every file in `out/` to the ingest bucket as an audit
 * trail. It used to only ever PutObject, so the bucket accumulated: files that
 * a later build stopped emitting stayed there forever, and the bucket drifted
 * further from `out/` with every publish.
 *
 * That drift is not cosmetic. The bucket held a rendered copy of an UNPUBLISHED
 * draft post (`posts/a-where-and-a-prayer.html`, from before commit 34eb0cc
 * removed a legacy `/posts` route that bypassed CMS publish state) for eight
 * weeks after the route itself was gone. An artifact store that keeps content
 * the CMS considers unpublished is a liability, so the mirror now prunes.
 */

/**
 * Keys present in the bucket but not in the export — safe to delete.
 *
 * Both sides are bucket-style keys: POSIX, NO leading slash (`blog/x.html`),
 * which is what `ListObjectsV2` returns and what the upload uses. Note this
 * differs from the Amplify deployment's fileMap keys, which DO carry a leading
 * slash; mixing the two conventions would make every key look stale.
 */
export function staleKeys(bucketKeys: string[], exportKeys: string[]): string[] {
  // An empty export means the build produced nothing — deleting the entire
  // bucket on the strength of that would destroy the audit trail over what is
  // almost certainly a broken build. The caller checks this too; belt and
  // braces, because the failure is unrecoverable.
  if (exportKeys.length === 0) {
    throw new Error('refusing to prune the ingest bucket against an empty export');
  }
  const keep = new Set(exportKeys);
  return bucketKeys.filter((key) => !keep.has(key)).sort();
}

/** S3's DeleteObjects caps each request at 1000 keys. */
export const DELETE_BATCH_SIZE = 1000;

/** Split keys into DeleteObjects-sized batches. */
export function deleteBatches(keys: string[], size = DELETE_BATCH_SIZE): string[][] {
  const batches: string[][] = [];
  for (let i = 0; i < keys.length; i += size) {
    batches.push(keys.slice(i, i + size));
  }
  return batches;
}
