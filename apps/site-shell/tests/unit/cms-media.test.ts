import { MEDIA_IMAGE_SIZES, MEDIA_SIZE_PREFERENCE } from '@/lib/cms/image-sizes';
import { resolveMedia } from '@/lib/cms/media';
import type { Media } from '@/payload-types';

/**
 * `resolveMedia` used to hand back `ref.filename` — the untouched original — as
 * the `src`, which is why the static export had to ship a 3.6 MB file for every
 * hero (issue #58). It now points at the widest GENERATED variant, and
 * `scripts/build-static.ts` prunes whatever is left unreferenced.
 *
 * The fallback chain is the load-bearing part. sharp never upscales, so Payload
 * emits a variant only when the source is at least that wide: the heroes that
 * predate the `large` size (media 4, 5, 6) have `large: null`, and assuming
 * otherwise would resolve them to an empty `src`.
 */

type Variant = NonNullable<NonNullable<Media['sizes']>['large']>;

function variant(name: string, width: number, height: number): Variant {
  return {
    url: `http://cms.example.com/api/media/file/${name}-${width}x${height}.jpg`,
    width,
    height,
    mimeType: 'image/jpeg',
    filesize: width * height,
    filename: `${name}-${width}x${height}.jpg`,
  };
}

function media(sizes: Media['sizes']): Media {
  return {
    id: 12,
    alt: 'A hero',
    caption: 'Shot on film',
    blurDataURL: 'data:image/webp;base64,AAAA',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    url: 'http://cms.example.com/api/media/file/hero.jpg',
    filename: 'hero.jpg',
    mimeType: 'image/jpeg',
    filesize: 3_600_000,
    width: 2752,
    height: 1536,
    ...(sizes ? { sizes } : {}),
  };
}

describe('MEDIA_SIZE_PREFERENCE', () => {
  it('is derived from the collection imageSizes, widest first', () => {
    expect(MEDIA_SIZE_PREFERENCE).toEqual(['large', 'medium', 'small', 'thumbnail']);
    expect([...MEDIA_SIZE_PREFERENCE].sort()).toEqual(
      MEDIA_IMAGE_SIZES.map((size) => size.name).sort(),
    );
  });
});

describe('resolveMedia variant resolution', () => {
  it('resolves to the large variant when one was generated', () => {
    const resolved = resolveMedia(
      media({
        thumbnail: variant('hero', 320, 179),
        small: variant('hero', 640, 357),
        medium: variant('hero', 1024, 572),
        large: variant('hero', 1600, 893),
      }),
    );

    expect(resolved?.url).toBe('/media/hero-1600x893.jpg');
    expect(resolved?.width).toBe(1600);
    expect(resolved?.height).toBe(893);
  });

  it('falls back to medium when large is null (source narrower than 1600px)', () => {
    const resolved = resolveMedia(
      media({
        thumbnail: variant('hero', 320, 179),
        small: variant('hero', 640, 357),
        medium: variant('hero', 1024, 572),
        large: { url: null, width: null, height: null, filename: null },
      }),
    );

    expect(resolved?.url).toBe('/media/hero-1024x572.jpg');
    expect(resolved?.width).toBe(1024);
    expect(resolved?.height).toBe(572);
  });

  it('walks all the way down to thumbnail when it is the only variant', () => {
    const resolved = resolveMedia(media({ thumbnail: variant('hero', 320, 179) }));

    expect(resolved?.url).toBe('/media/hero-320x179.jpg');
    expect(resolved?.width).toBe(320);
  });

  it('falls back to the original when no variants exist at all', () => {
    const resolved = resolveMedia(media(undefined));

    expect(resolved?.url).toBe('/media/hero.jpg');
    expect(resolved?.width).toBe(2752);
    expect(resolved?.height).toBe(1536);
  });

  it('skips a variant that has no usable dimensions rather than mis-sizing the img', () => {
    // width/height are emitted as <img> attributes, so they must describe the
    // file `url` points at — a variant missing them is not a usable answer.
    const resolved = resolveMedia(
      media({
        medium: variant('hero', 1024, 572),
        large: { url: null, width: 1600, height: null, filename: 'hero-1600x893.jpg' },
      }),
    );

    expect(resolved?.url).toBe('/media/hero-1024x572.jpg');
    expect(resolved?.height).toBe(572);
  });

  it('still lists every available variant in srcSet', () => {
    const resolved = resolveMedia(
      media({
        thumbnail: variant('hero', 320, 179),
        small: variant('hero', 640, 357),
        medium: variant('hero', 1024, 572),
        large: { url: null, width: null, height: null, filename: null },
      }),
    );

    const entries = (resolved?.srcSet ?? '').split(', ');
    expect(entries).toEqual([
      '/media/hero-320x179.jpg 320w',
      '/media/hero-640x357.jpg 640w',
      '/media/hero-1024x572.jpg 1024w',
    ]);
    // The chosen src is one of the srcSet candidates, never a file absent from it.
    expect(entries.some((entry) => entry.startsWith(`${resolved?.url ?? ''} `))).toBe(true);
  });

  it('preserves the rest of the resolved shape', () => {
    const resolved = resolveMedia(media({ large: variant('hero', 1600, 893) }));

    expect(resolved?.alt).toBe('A hero');
    expect(resolved?.caption).toBe('Shot on film');
    expect(resolved?.blurDataURL).toBe('data:image/webp;base64,AAAA');
  });

  it('returns null for an unpopulated relationship', () => {
    expect(resolveMedia(12)).toBeNull();
    expect(resolveMedia(null)).toBeNull();
  });
});
