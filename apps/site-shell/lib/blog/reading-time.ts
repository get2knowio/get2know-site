import { rootNodes, walk } from '@/lib/rich-text/headings';

const WORDS_PER_MINUTE = 200;

/** Whole minutes to read a post's text, its code included, and never less than one (spec 019, FR-009). */
export function readingMinutes(body: unknown): number {
  let words = 0;
  for (const node of walk(rootNodes(body))) {
    const fields = typeof node.fields === 'object' && node.fields !== null ? (node.fields as Record<string, unknown>) : {};
    const text = node.type === 'text' ? node.text : node.type === 'block' ? fields.code : null;
    if (typeof text === 'string') words += text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  }
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
