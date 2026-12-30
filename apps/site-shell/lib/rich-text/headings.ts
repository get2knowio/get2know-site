/**
 * The headings in the CMS's rich text, and an address for each (spec 019,
 * FR-012). The address is made from the heading's words, so a link to it works
 * for as long as the words stay.
 */
export type RichNode = Record<string, unknown> & { type?: string };

export interface Heading {
  id: string;
  text: string;
  /** 2 to 6. A page has its own h1, so one typed in the text counts as 2. */
  level: number;
}

/** Addresses that the pages around the text use themselves. */
const TAKEN = [
  'main-content',
  'site-menu',
  'what-it-does',
  'how-it-works',
  'getting-started',
  'at-a-glance',
  'works-well-with',
  'from-the-blog',
  'whats-next',
  'keep-reading',
];

const childrenOf = (node: RichNode): RichNode[] =>
  Array.isArray(node.children)
    ? node.children.filter((child): child is RichNode => typeof child === 'object' && child !== null)
    : [];

export function* walk(nodes: readonly RichNode[]): Generator<RichNode> {
  for (const node of nodes) {
    yield node;
    yield* walk(childrenOf(node));
  }
}

export const rootNodes = (data: unknown): RichNode[] =>
  typeof data === 'object' && data !== null && 'root' in data ? childrenOf(data.root as RichNode) : [];

export const textOf = (node: RichNode): string =>
  [...walk([node])]
    .map((one) => (one.type === 'text' && typeof one.text === 'string' ? one.text : one.type === 'linebreak' ? ' ' : ''))
    .join('')
    .trim();

export const levelOf = (node: RichNode): number =>
  typeof node.tag === 'string' && /^h[2-6]$/.test(node.tag) ? Number(node.tag[1]) : 2;

const toId = (text: string): string =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}'’]/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '') || 'section';

/** Every heading with words in it, by its node. Two with the same words get different addresses. */
export function headingsIn(data: unknown): Map<RichNode, Heading> {
  const used = new Set(TAKEN);
  const found = new Map<RichNode, Heading>();
  for (const node of walk(rootNodes(data))) {
    if (node.type !== 'heading') continue;
    const text = textOf(node);
    if (!text) continue;
    const base = toId(text);
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    found.set(node, { id, text, level: levelOf(node) });
  }
  return found;
}
