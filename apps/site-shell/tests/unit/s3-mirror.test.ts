import { DELETE_BATCH_SIZE, deleteBatches, staleKeys } from '@/lib/build/s3-mirror';

/**
 * The ingest bucket used to be append-only: deploy-static only ever PutObject'd,
 * so anything a later build stopped emitting stayed forever. It kept a rendered
 * copy of an UNPUBLISHED draft (`posts/a-where-and-a-prayer.html`) for eight
 * weeks after commit 34eb0cc removed the legacy `/posts` route that produced it.
 *
 * Pruning is destructive, so the guard matters as much as the diff.
 */

describe('staleKeys', () => {
  it('returns what the bucket has and the export does not', () => {
    const bucket = [
      'index.html',
      'blog.html',
      'blog/ai-grocery-savings.html',
      'posts/a-where-and-a-prayer.html',
      'posts/ai-grocery-savings.html',
      'hero-mockup.html',
    ];
    const exported = ['index.html', 'blog.html', 'blog/ai-grocery-savings.html'];

    expect(staleKeys(bucket, exported)).toEqual([
      'hero-mockup.html',
      'posts/a-where-and-a-prayer.html',
      'posts/ai-grocery-savings.html',
    ]);
  });

  it('is empty when the bucket already mirrors the export', () => {
    const keys = ['index.html', 'blog.html'];
    expect(staleKeys(keys, keys)).toEqual([]);
  });

  it('never reports a key the export still emits', () => {
    const exported = ['media/hero.jpg', '_next/static/chunks/abc.js'];
    expect(staleKeys([...exported, 'gone.html'], exported)).toEqual(['gone.html']);
  });

  it('refuses to prune against an empty export', () => {
    // A broken build that emitted nothing would otherwise delete the whole
    // audit trail — unrecoverable, on the strength of a build failure.
    expect(() => staleKeys(['index.html'], [])).toThrow(/empty export/);
  });

  it('treats keys as bucket-style, with no leading slash', () => {
    // Amplify's fileMap keys DO carry a leading slash. Mixing the conventions
    // would make every single key look stale and delete the entire bucket.
    expect(staleKeys(['blog.html'], ['/blog.html'])).toEqual(['blog.html']);
  });
});

describe('deleteBatches', () => {
  it('splits at S3s 1000-key DeleteObjects limit', () => {
    const keys = Array.from({ length: 2500 }, (_, i) => `f${i}.html`);
    const batches = deleteBatches(keys);
    expect(batches.map((b) => b.length)).toEqual([1000, 1000, 500]);
    expect(batches.flat()).toEqual(keys);
    expect(DELETE_BATCH_SIZE).toBe(1000);
  });

  it('returns nothing for no keys', () => {
    expect(deleteBatches([])).toEqual([]);
  });
});
