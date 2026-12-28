/** @jest-environment node */
import { refuseNestedFiles } from '@/collections/hooks/plain-file-names';
import { Media } from '@/collections/Media';
import { PRIVATE_ARTWORK_SOURCE } from '@/lib/cms/private-artwork.mjs';

/**
 * Artwork sits below the public media folder, so two public routes could reach
 * it: Next's `public/` folder and Payload's image endpoint (spec 013, FR-004).
 * Both were found open in testing, through a percent-encoded address.
 */
type PathToRegexp = (source: string, keys: unknown[], options: object) => RegExp;
// Next's own copy, which ships without types.
const { pathToRegexp } = jest.requireActual<{ pathToRegexp: PathToRegexp }>(
  'next/dist/compiled/path-to-regexp',
);

describe('the artwork address on the server', () => {
  // The options Next uses for a rewrite source.
  const blocked = pathToRegexp(PRIVATE_ARTWORK_SOURCE, [], { strict: true, sensitive: false });

  const folder = 'media/private-artwork/';
  const encode = (char: string): string => `%${char.charCodeAt(0).toString(16)}`;

  it.each([
    `/${folder}logo.svg`,
    ...[...folder].map((c, i) => `/${folder.slice(0, i)}${encode(c)}${folder.slice(i + 1)}logo.svg`),
    `/${[...folder].map(encode).join('')}logo.svg`,
    '/media%2Fprivate-artwork%2Flogo.svg',
  ])('blocks %s', (address) => {
    expect(blocked.test(address)).toBe(true);
  });

  it.each(['/media/hero.jpg', '/media/private.jpg', '/media/hero%20one.jpg', '/projects/media'])(
    'leaves %s alone',
    (address) => {
      expect(blocked.test(address)).toBe(false);
    },
  );
});

describe('the public image endpoint', () => {
  const ask = (filename: string) =>
    refuseNestedFiles({} as never, { params: { filename } } as never) as Response | undefined;

  it('refuses a file in a subfolder and serves the rest', () => {
    expect(ask('private-artwork/logo.svg')?.status).toBe(404);
    expect(ask('x/../private-artwork/logo.svg')?.status).toBe(404);
    expect(ask('hero-640x360.jpg')).toBeUndefined();
  });

  it('is wired into the media collection', () => {
    expect(Media.upload).toMatchObject({ handlers: [refuseNestedFiles] });
  });
});
