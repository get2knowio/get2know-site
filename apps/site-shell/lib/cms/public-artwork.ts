/**
 * How a published project's logo and screenshot reach the site (spec 017, FR-015;
 * spec 018, FR-035).
 *
 * The originals are private and stay so (./private-artwork.mjs). The finished
 * site gets copies under `/artwork/`, in the sizes the page uses, written by
 * lib/build/public-artwork.ts from the `copies` listed here. While the CMS
 * serves the page itself, for a preview, it reads the originals through
 * Payload's signed-in endpoint instead.
 *
 * Every copy keeps the original's whole file name, so the check before each
 * update can recognize one that shouldn't be there (lib/site-update/check.ts).
 */
import type { Artwork, Project } from '@/payload-types';

export const PUBLIC_ARTWORK_DIR = 'artwork';

/** Twice the size it is shown at on a desktop, and on a phone. */
const SCREENSHOT_WIDTHS = [720, 1440];

/** A file to write under `/artwork/` in the finished site. */
export interface ArtworkCopy {
  /** The original's file name. */
  from: string;
  /** The path under `/artwork/`, not encoded. */
  to: string;
  /** For a screenshot, the width to make it. Logos are copied. */
  width?: number;
  /** For a screenshot cropped to the shape that social sites show. */
  isShareImage?: boolean;
}

export interface ArtworkImage {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
  alt: string;
}

export interface PublicArtwork {
  image: ArtworkImage;
  copies: ArtworkCopy[];
}

type ArtworkRef = Artwork | number | null | undefined;

/** Safe inside an attribute, a script and a `srcset`, whatever the file is called. */
const encode = (name: string): string =>
  encodeURIComponent(name).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

const publicUrl = (copy: ArtworkCopy): string =>
  `/${PUBLIC_ARTWORK_DIR}/${copy.to.split('/').map(encode).join('/')}`;

const cmsUrl = (filename: string): string => `/api/artwork/file/${encode(filename)}`;

/** Are we making the finished site, or is the CMS serving the page? */
const isExport = (): boolean => process.env.STATIC_EXPORT === '1';

export function publicLogo(ref: ArtworkRef, name: string, exporting = isExport()): PublicArtwork | null {
  if (!ref || typeof ref !== 'object' || !ref.filename) return null;
  const copy: ArtworkCopy = { from: ref.filename, to: ref.filename };
  return {
    image: {
      src: exporting ? publicUrl(copy) : cmsUrl(ref.filename),
      ...(ref.width && ref.height ? { width: ref.width, height: ref.height } : {}),
      alt: name,
    },
    copies: [copy],
  };
}

export function publicScreenshot(ref: ArtworkRef, exporting = isExport()): PublicArtwork | null {
  if (!ref || typeof ref !== 'object' || !ref.filename || !ref.width || !ref.height) return null;
  const { filename: from, width, height, alt } = ref;
  // Never larger than the original, which would only blur it.
  const widths = [...new Set(SCREENSHOT_WIDTHS.map((w) => Math.min(w, width)))];
  const copies = widths.map((w) => ({ from, to: `${w}/${from}.webp`, width: w }));
  const urls = copies.map((copy) => `${publicUrl(copy)} ${copy.width}w`);
  const largest = copies.at(-1);
  return {
    image: {
      src: exporting && largest ? publicUrl(largest) : cmsUrl(from),
      ...(exporting && urls.length > 1 ? { srcSet: urls.join(', ') } : {}),
      width,
      height,
      alt: alt ?? '',
    },
    copies,
  };
}

/**
 * The picture that social sites show with a link to the project's page. A JPEG,
 * because some of them don't show WebP. Only for the finished site.
 */
export function publicShareImage(ref: ArtworkRef): { url: string; alt: string; copy: ArtworkCopy } | null {
  if (!ref || typeof ref !== 'object' || !ref.filename) return null;
  const copy: ArtworkCopy = { from: ref.filename, to: `share/${ref.filename}.jpg`, isShareImage: true };
  return { url: publicUrl(copy), alt: ref.alt ?? '', copy };
}

/**
 * Every file the published projects' pages may use. What no page mentions isn't
 * written (lib/build/public-artwork.ts).
 */
export const artworkOf = (projects: readonly Pick<Project, 'logo' | 'name' | 'picture'>[]): ArtworkCopy[] =>
  projects.flatMap(({ logo, name, picture }) => {
    const screenshot = picture?.kind === 'screenshot' ? picture.screenshot : null;
    const share = publicShareImage(screenshot);
    return [
      ...(publicLogo(logo, name)?.copies ?? []),
      ...(publicScreenshot(screenshot)?.copies ?? []),
      ...(share ? [share.copy] : []),
    ];
  });
