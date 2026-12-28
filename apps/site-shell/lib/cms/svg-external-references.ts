/**
 * Does this SVG point at anything outside itself? (spec 013, FR-017)
 *
 * Payload already refuses SVGs with scripts, event handlers and embedded web
 * pages. It allows links to outside files, which would let a logo load from
 * another site, or tell that site who opened it.
 *
 * The check allows known-safe references and refuses the rest, so an odd or
 * obfuscated file fails closed. Safe means a reference to another part of the
 * same file (`#gradient`) or a picture embedded in it.
 */
const SAFE_REFERENCE = /^\s*(?:#|data:image\/(?:png|jpe?g|webp|gif);base64,)/i;

const fromCodePoint = (code: number): string =>
  code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';

/** Undo `&#104;`-style escapes, which can spell out an address. */
const decodeEntities = (text: string): string =>
  text
    .replace(/&#x([\da-f]+);/gi, (_, hex: string) => fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');

export function hasExternalReferences(file: Uint8Array): boolean {
  let source: string;
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(file);
  } catch {
    return true; // Not UTF-8, so the checks below can't be relied on.
  }
  const declared = /<\?xml[^>]*\bencoding\s*=\s*["']([^"']+)["']/i.exec(source)?.[1];
  if (source.includes('\0') || (declared && !/^(?:utf-8|us-ascii)$/i.test(declared))) return true;

  // Attribute values, read before entities are decoded so that an escaped quote
  // can't end one early.
  for (const match of source.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const name = (match[1] ?? '').toLowerCase();
    const value = decodeEntities(match[2] ?? match[3] ?? '');
    const localName = name.slice(name.lastIndexOf(':') + 1);
    if (name === 'xml:base') return true;
    if (['href', 'src', 'data'].includes(localName) && !SAFE_REFERENCE.test(value)) return true;
  }

  // Style rules, in attributes or a <style> element. A CSS escape (`u\72l(`) or
  // comment can hide a reference, so neither may sit in a file that has styles.
  const decoded = decodeEntities(source);
  if (/@import|image-set\s*\(|image\s*\(/i.test(decoded)) return true;
  if (/<style[\s>]|\sstyle\s*=/i.test(source) && decoded.includes('\\')) return true;
  for (const match of decoded.matchAll(/url\s*\(\s*["']?([^)]*)/gi)) {
    if (!SAFE_REFERENCE.test(match[1] ?? '')) return true;
  }
  return false;
}
