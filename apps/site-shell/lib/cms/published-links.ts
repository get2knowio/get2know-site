/**
 * Leave out links to anything that isn't published (spec 014, FR-002).
 *
 * The pages read through the Local API, which fills in a linked project whole,
 * draft or not. So whatever a page is given goes through here first: a page
 * can't show, or send along in its data, what it never received.
 */
import type { Payload } from 'payload';

/** The collections that can be linked to and can be drafts. */
const LINKABLE = ['posts', 'projects', 'merch'] as const;
type Linkable = (typeof LINKABLE)[number];

const isLinkable = (value: unknown): value is Linkable => LINKABLE.includes(value as Linkable);

/** `projects:12` for everything published. */
export type PublishedIds = ReadonlySet<string>;

export async function readPublishedIds(cms: Payload): Promise<PublishedIds> {
  const ids = new Set<string>();
  for (const collection of LINKABLE) {
    const { docs } = await cms.find({
      collection,
      depth: 0,
      pagination: false,
      select: {},
      where: { _status: { equals: 'published' } },
    });
    for (const doc of docs) ids.add(`${collection}:${String(doc.id)}`);
  }
  return ids;
}

type Node = Record<string, unknown>;
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const idOf = (reference: unknown): string | null => {
  const id = isNode(reference) ? reference.id : reference;
  return typeof id === 'number' || typeof id === 'string' ? String(id) : null;
};

/** Relationship fields that name projects without saying so in the data. */
const PROJECT_LISTS = new Set(['projects']);

/** A row such as a related project, whose whole point is the project it links to. */
const linksToDraft = (row: unknown, published: PublishedIds): boolean =>
  isNode(row) && 'project' in row && !published.has(`projects:${idOf(row.project) ?? ''}`);

/** The document an internal rich-text link points at. */
const linkTarget = (node: unknown): { relationTo: Linkable; value: unknown } | null => {
  if (!isNode(node) || !isNode(node.fields) || !isNode(node.fields.doc)) return null;
  const { relationTo, value } = node.fields.doc;
  return isLinkable(relationTo) ? { relationTo, value } : null;
};

/** A copy of `value` with every link to an unpublished entry left out. */
export function withPublishedLinks<T>(value: T, published: PublishedIds): T {
  const visit = (node: unknown, key?: string): unknown => {
    if (Array.isArray(node)) {
      return node.flatMap((item: unknown): unknown[] => {
        if (key !== undefined && PROJECT_LISTS.has(key) && !published.has(`projects:${idOf(item) ?? ''}`)) {
          return [];
        }
        if (linksToDraft(item, published)) return [];
        const target = linkTarget(item);
        if (target && !published.has(`${target.relationTo}:${idOf(target.value) ?? ''}`)) {
          // Keep the words, drop the link around them.
          const children = isNode(item) && Array.isArray(item.children) ? item.children : [];
          return children.map((child) => visit(child));
        }
        return [visit(item)];
      });
    }
    if (!isNode(node)) return node;
    return Object.fromEntries(Object.entries(node).map(([name, child]) => [name, visit(child, name)]));
  };
  return visit(value) as T;
}
