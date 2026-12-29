import {
  classifyPending,
  summarizePending,
  type LatestDraftVersion,
  type MainDoc,
} from '@/lib/publish-queue/pending';

/**
 * The queue exists because the admin list view answers "what needs publishing?"
 * only half way: a doc that is LIVE but edited since still reads "Published"
 * there, since the newer draft lives only in `_versions`. Editing through MCP
 * produces exactly that, so these two cases must stay distinguishable — and
 * mislabelling them is the one thing that would matter, since `new` means
 * "putting this on the public internet for the first time".
 */

/** Overrides may pass `undefined` to mean "this field is absent on the doc". */
type Overrides<T> = { [K in keyof T]?: T[K] | undefined };

/** Drop undefined keys, so an override of `undefined` removes the field
 *  outright rather than setting it — which `exactOptionalPropertyTypes` (and
 *  the real Payload documents) treat as different things. */
const strip = <T>(value: Record<string, unknown>): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

const version = (over: Overrides<LatestDraftVersion> = {}): LatestDraftVersion =>
  strip<LatestDraftVersion>({
    parent: 1,
    updatedAt: '2026-09-03T18:00:00.000Z',
    version: { _status: 'draft', title: 'A Post', slug: 'a-post' },
    ...over,
  });

const doc = (over: Overrides<MainDoc> = {}): MainDoc =>
  strip<MainDoc>({
    id: 1,
    _status: 'published',
    updatedAt: '2026-09-03T12:00:00.000Z',
    title: 'A Post',
    slug: 'a-post',
    ...over,
  });

describe('classifyPending', () => {
  it('labels a live doc edited since publish as changed', () => {
    const items = classifyPending('posts', [version()], [doc()]);

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      collection: 'posts',
      id: 1,
      kind: 'changed',
      title: 'A Post',
      editedAt: '2026-09-03T18:00:00.000Z',
      publishedAt: '2026-09-03T12:00:00.000Z',
    });
  });

  it('labels a never-published doc as new', () => {
    const items = classifyPending(
      'posts',
      [version()],
      [doc({ _status: 'draft', updatedAt: undefined })],
    );

    expect(items[0]?.kind).toBe('new');
    expect(items[0]).not.toHaveProperty('publishedAt');
  });

  it('tells a project that was taken down from one that was never announced', () => {
    const version = (announcedAt: string | null) => ({
      parent: 1,
      updatedAt: '2026-09-02T00:00:00Z',
      version: { _status: 'draft', name: 'Lantern', announcedAt },
    });
    const main = [{ id: 1, _status: 'draft' }];
    expect(classifyPending('projects', [version(null)], main)[0]?.kind).toBe('new');
    expect(classifyPending('projects', [version('2026-08-01T00:00:00Z')], main)[0]?.kind).toBe('withdrawn');
  });

  it('ignores a draft version older than what is already live', () => {
    // Guards against trusting the `latest` flag alone: if the live version
    // already carries these edits, the doc is not pending and must not be
    // offered for publish.
    const items = classifyPending(
      'posts',
      [version({ updatedAt: '2026-09-03T11:00:00.000Z' })],
      [doc({ updatedAt: '2026-09-03T12:00:00.000Z' })],
    );

    expect(items).toEqual([]);
  });

  it('ignores a version whose parent no longer exists', () => {
    // Deleted, or filtered out by access control — nobody can publish it.
    expect(classifyPending('posts', [version({ parent: 99 })], [doc({ id: 1 })])).toEqual([]);
  });

  it('reads the title from name when the collection has no title field', () => {
    // Posts use `title`; Projects and Merch use `name`.
    const items = classifyPending(
      'projects',
      [version({ version: { _status: 'draft', name: 'Remo', slug: 'remo' } })],
      [doc({ name: 'Remo', title: undefined })],
    );

    expect(items[0]?.title).toBe('Remo');
    expect(items[0]?.slug).toBe('remo');
  });

  it('falls back to a legible label when a doc has neither', () => {
    const items = classifyPending(
      'posts',
      [version({ version: { _status: 'draft' } })],
      [doc({ title: undefined, name: undefined })],
    );

    expect(items[0]?.title).toBe('Untitled (1)');
  });

  it('matches ids across string/number representations', () => {
    // findVersions returns `parent`, find returns `id`; the adapters do not
    // guarantee the same JS type for both.
    const items = classifyPending('posts', [version({ parent: '1' })], [doc({ id: 1 })]);
    expect(items).toHaveLength(1);
  });
});

describe('summarizePending', () => {
  it('counts each kind separately and lists most recently edited first', () => {
    const summary = summarizePending([
      ...classifyPending('posts', [version({ updatedAt: '2026-09-03T14:00:00.000Z' })], [doc()]),
      ...classifyPending(
        'projects',
        [version({ parent: 2, updatedAt: '2026-09-03T19:00:00.000Z' })],
        [doc({ id: 2, name: 'Remo' })],
      ),
      ...classifyPending(
        'merch',
        [version({ parent: 3, updatedAt: '2026-09-03T09:00:00.000Z' })],
        [doc({ id: 3, _status: 'draft', updatedAt: undefined, name: 'Mug' })],
      ),
    ]);

    expect(summary.counts).toEqual({ total: 3, changed: 2, new: 1, withdrawn: 0 });
    expect(summary.items.map((i) => i.collection)).toEqual(['projects', 'posts', 'merch']);
  });

  it('reports an empty queue as zero rather than omitting counts', () => {
    expect(summarizePending([]).counts).toEqual({ total: 0, changed: 0, new: 0, withdrawn: 0 });
  });
});
