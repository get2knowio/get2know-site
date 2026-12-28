import { tidyRelatedProjects } from '@/collections/hooks/related-projects';

// Payload ships ES modules only, which this Jest setup cannot load.
jest.mock('payload', () => ({
  ValidationError: class ValidationError extends Error {},
}));

type HookArgs = Parameters<typeof tidyRelatedProjects>[0];

const run = (related: unknown, ownId?: number): unknown =>
  tidyRelatedProjects({
    data: { name: 'Lantern', related },
    originalDoc: ownId === undefined ? undefined : { id: ownId },
    req: { t: (key: string) => key },
  } as unknown as HookArgs);

/** Spec 013, FR-015 and its edge cases. */
describe('tidyRelatedProjects', () => {
  it('drops a row whose project was deleted and keeps the order of the rest', () => {
    expect(run([{ project: 3 }, { project: null, note: 'gone' }, { project: { id: 2 } }], 1)).toEqual({
      name: 'Lantern',
      related: [{ project: 3 }, { project: { id: 2 } }],
    });
  });

  it('refuses a link to itself', () => {
    expect(() => run([{ project: 1 }], 1)).toThrow();
  });

  it('refuses the same project twice', () => {
    expect(() => run([{ project: 2 }, { project: { id: 2 } }], 1)).toThrow();
  });

  it('leaves an entry without related projects untouched', () => {
    expect(run(undefined, 1)).toEqual({ name: 'Lantern', related: undefined });
  });
});
