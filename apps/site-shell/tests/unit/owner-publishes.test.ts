/** @jest-environment node */
import { assistantsSaveDrafts, isAssistant, keepAnnouncedDate, ownerDeletes } from '@/collections/hooks/owner-publishes';

// Payload ships ES modules only, which this Jest setup cannot load.
jest.mock('payload', () => ({ APIError: class APIError extends Error {} }));

const publicIds = new Set(['1']);
jest.mock('@/collections/hooks/publish', () => ({
  hasPublicCopy: (_req: unknown, _collection: string, id: unknown) => Promise.resolve(publicIds.has(String(id))),
  wasPublic: (_req: unknown, _collection: string, id: unknown) => publicIds.has(String(id)),
}));

/** Only the owner announces a project (spec 014, FR-006, FR-013 and FR-014). */

const owner = { payloadAPI: 'REST', user: { id: 1, collection: 'users' } };
/** The MCP plugin runs as the key's owner, so only the route tells them apart. */
const assistant = { payloadAPI: 'MCP', user: { id: 1, collection: 'users' } };

type Args = Record<string, unknown>;
const operate = (operation: string, args: Args, req: unknown = assistant): Promise<Args> =>
  Promise.resolve(
    assistantsSaveDrafts({ args, operation, req } as unknown as Parameters<typeof assistantsSaveDrafts>[0]),
  ) as Promise<Args>;

const change = (data: Args, extra: Args = {}, req: unknown = owner, row: Args | null = null): Promise<Args> =>
  Promise.resolve(
    keepAnnouncedDate({
      collection: { slug: 'projects' },
      data,
      operation: 'update',
      req: { ...(req as Args), payload: { db: { findOne: () => Promise.resolve(row) } } },
      ...extra,
    } as unknown as Parameters<typeof keepAnnouncedDate>[0]),
  ) as Promise<Args>;

describe("an assistant's key", () => {
  it('is told apart from someone signed in', () => {
    expect(isAssistant(assistant as never)).toBe(true);
    expect(isAssistant({ payloadAPI: 'REST', user: { collection: 'payload-mcp-api-keys' } } as never)).toBe(true);
    expect(isAssistant(owner as never)).toBe(false);
    // Imports and other scripts run without a user.
    expect(isAssistant({ payloadAPI: 'local', user: null } as never)).toBe(false);
  });

  it.each([
    ['create a published project', 'create', { data: { name: 'Lantern', _status: 'published' } }],
    ['publish a draft', 'update', { id: 2, data: { _status: 'published' } }],
    ['publish a draft along with a change', 'update', { id: 2, data: { name: 'x', _status: 'published' } }],
    ['publish the waiting changes of a live project', 'update', { id: 1, data: { _status: 'published' } }],
    ['publish several at once', 'update', { where: {}, data: { name: 'x', _status: 'published' } }],
    ['unpublish a live project', 'update', { id: 1, data: { _status: 'draft' } }],
    ['delete a project', 'delete', { id: 2 }],
  ])("can't %s", async (_, operation, args) => {
    await expect(operate(operation, args)).rejects.toThrow('Only the site owner can');
  });

  it.each([
    ['without saying how', {}],
    ['as published', { _status: 'published' }],
    ['as a draft', { _status: 'draft' }],
  ])('saves a change to a live project as a draft when sent %s', async (_, status) => {
    expect(await operate('update', { id: 1, draft: false, data: { summary: 'New', ...status } })).toEqual({
      id: 1,
      draft: true,
      data: { summary: 'New', _status: 'draft' },
    });
  });

  it("can't set what only the owner decides", async () => {
    const args = await operate('create', { data: { name: 'Lantern', nameAllowed: true, announcedAt: '2026-01-01' } });
    expect(args.data).toEqual({ name: 'Lantern', _status: 'draft' });
  });

  it('is still refused if a publish gets past the first check', async () => {
    await expect(change({ _status: 'published' }, {}, assistant)).rejects.toThrow('Only the site owner can');
    expect(() => void ownerDeletes({ req: assistant } as never)).toThrow('Only the site owner can');
  });

  it('leaves the owner alone', async () => {
    const args = { id: 1, data: { _status: 'published' } };
    expect(await operate('update', args, owner)).toBe(args);
    expect(await operate('delete', args, owner)).toBe(args);
  });
});

describe('the announced date', () => {
  it('is set the first time a project is published, and kept after that', async () => {
    expect((await change({ _status: 'published' }, { originalDoc: { id: 2 } })).announcedAt).toEqual(expect.any(String));
    const data = { _status: 'published', announcedAt: '2026-01-01' };
    expect(await change(data, { originalDoc: { id: 2 } })).toBe(data);
  });

  it("isn't set by saving a draft", async () => {
    expect((await change({ _status: 'draft' }, { originalDoc: { id: 2 } })).announcedAt).toBeUndefined();
  });

  it("can't be cleared while the project is public, and can be afterwards", async () => {
    const cleared = { _status: 'published', announcedAt: null };
    const row = { id: 1, announcedAt: '2026-01-01' };
    expect((await change(cleared, { originalDoc: { id: 1 } }, owner, row)).announcedAt).toBe('2026-01-01');
    expect((await change({ ...cleared, _status: 'draft' }, { originalDoc: { id: 2 } })).announcedAt).toBeNull();
  });

  it("isn't set while updates to the live site are off, and an earlier one is kept", async () => {
    process.env.DISABLE_PUBLISH_PIPELINE = '1';
    try {
      const publish = { _status: 'published' };
      expect((await change(publish, { originalDoc: { id: 2 } })).announcedAt).toBeNull();
      expect((await change(publish, { operation: 'create' })).announcedAt).toBeNull();
      // Taken down again: it was never on the live site, so its name stays protected.
      expect((await change({ _status: 'draft' }, { originalDoc: { id: 1 } }, owner, { id: 1 })).announcedAt).toBeNull();
      const row = { id: 1, announcedAt: '2026-01-01' };
      expect((await change({ _status: 'draft' }, { originalDoc: { id: 1 } }, owner, row)).announcedAt).toBe('2026-01-01');
    } finally {
      delete process.env.DISABLE_PUBLISH_PIPELINE;
    }
    expect((await change({ _status: 'draft' }, { originalDoc: { id: 1 } }, owner, { id: 1 })).announcedAt).toEqual(
      expect.any(String),
    );
  });

  it("isn't copied to a duplicate", async () => {
    const copy = await change({ _status: 'draft', announcedAt: '2026-01-01' }, { operation: 'create' });
    expect(copy.announcedAt).toBeNull();
  });
});
