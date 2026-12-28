/**
 * Where project artwork (logos and screenshots) is stored, and why it needs
 * guarding (spec 013, FR-004 and FR-017).
 *
 * Artwork lives in a subfolder of the media folder because that folder is the
 * one persistent volume the CMS has: anything outside it is lost at the next
 * update, and it is what an uploads backup covers. But the media folder is also
 * `public/media`, which means three things would publish artwork by default:
 *
 *   1. the running server serves everything in `public/` to anyone,
 *   2. Payload serves everything under the media folder as a public image, and
 *   3. the static export copies `public/` into the published site.
 *
 * So all three are closed off: next.config.mjs sends this path to a 404,
 * however the address is written; collections/hooks/plain-file-names.ts makes
 * the image endpoint refuse anything in a subfolder; and
 * lib/build/private-artwork.ts removes the folder from every export and fails
 * the build if any is left. The only way to read artwork is Payload's
 * signed-in file endpoint.
 *
 * `.mjs` so next.config.mjs can import it, as with lib/build/dist-dirs.mjs.
 */
export const PRIVATE_ARTWORK_DIR = 'private-artwork';

/** One character of an address, plain or percent-encoded: `p` or `%70`. */
const eitherForm = (char) => {
  const plain = char === '-' ? '\\-' : char;
  return `(?:${plain}|%${char.charCodeAt(0).toString(16)})`;
};

/**
 * The rewrite source that covers the artwork folder. Next matches rewrites
 * against the address as sent, but decodes it before looking in `public/`, so
 * a plain `/media/private-artwork/:path*` is walked past by writing any one
 * letter or slash as its percent code. This matches every such spelling.
 * Next ignores case here, which also covers `%2f` and `%2F`.
 */
export const PRIVATE_ARTWORK_SOURCE = `/:artwork(${[...`media/${PRIVATE_ARTWORK_DIR}`]
  .map(eitherForm)
  .join('')}.*)`;
