/**
 * Reads from the CMS what is public and what isn't, for a site update: the
 * build records it, the check looks for it, and the dashboard compares it with
 * the live site (spec 014).
 */
import path from 'path';

import type { CollectionSlug, GlobalSlug, Payload } from 'payload';

import type { Project } from '../../payload-types';
import { PRIVATE_ARTWORK_DIR } from '../cms/private-artwork.mjs';

import type { ProjectFile, PublishedPage, SiteContent, UnannouncedProject } from './check';
import type { LiveEntry } from './types';

/** Collections and single items whose published copy feeds the site. */
export const SITE_COLLECTIONS = ['posts', 'projects', 'merch'] as const satisfies readonly CollectionSlug[];
export const SITE_GLOBALS = ['whats-next', 'about'] as const satisfies readonly GlobalSlug[];

const GLOBAL_TITLES: Record<(typeof SITE_GLOBALS)[number], string> = {
  'whats-next': "What's next",
  about: 'About',
};

interface Row {
  id: number | string;
  _status?: string | null;
  title?: string | null;
  name?: string | null;
  slug?: string | null;
  updatedAt?: string | null;
}

const titleOf = (row: Row): string => row.title ?? row.name ?? `Untitled (${String(row.id)})`;

/**
 * Everything published right now. Reads the main rows, which hold what is
 * public; newer drafts live in the versions.
 */
export async function readPublishedEntries(payload: Payload): Promise<LiveEntry[]> {
  const entries: LiveEntry[] = [];
  for (const collection of SITE_COLLECTIONS) {
    const { docs } = await payload.find({
      collection,
      depth: 0,
      pagination: false,
      where: { _status: { equals: 'published' } },
    });
    for (const row of docs as Row[]) {
      entries.push({
        collection,
        id: String(row.id),
        title: titleOf(row),
        ...(row.slug ? { slug: row.slug } : {}),
        updatedAt: row.updatedAt ?? '',
      });
    }
  }
  for (const slug of SITE_GLOBALS) {
    const row = (await payload.findGlobal({ slug, depth: 0 })) as unknown as Partial<Row>;
    if (row._status === 'published') {
      entries.push({ collection: slug, id: slug, title: GLOBAL_TITLES[slug], updatedAt: row.updatedAt ?? '' });
    }
  }
  return entries;
}

interface UploadDoc {
  filename: string;
  url?: string | null;
  sizes?: Record<string, { filename?: string | null } | null> | null;
}

const isUploadDoc = (value: object): value is UploadDoc =>
  typeof (value as { filename?: unknown }).filename === 'string' && 'mimeType' in value;

/** Every uploaded file a document uses, resized copies included. Needs depth 1. */
export function filesUsedBy(node: unknown, found = new Map<string, ProjectFile>()): Map<string, ProjectFile> {
  if (Array.isArray(node)) {
    for (const item of node) filesUsedBy(item, found);
  } else if (node && typeof node === 'object') {
    if (isUploadDoc(node)) {
      const source = node.url?.includes('/artwork/file/') ? 'artwork' : 'media';
      const names = [node.filename, ...Object.values(node.sizes ?? {}).map((size) => size?.filename)];
      for (const filename of names) if (filename) found.set(`${source}:${filename}`, { filename, source });
    } else {
      for (const value of Object.values(node)) filesUsedBy(value, found);
    }
  }
  return found;
}

const GITHUB_ADDRESS = /github\.com\/([a-z\d][a-z\d-]*\/[\w.-]+)/gi;
const SOURCE_LINK = /github|source|code|repo/i;

/**
 * The project's own GitHub repository as `owner/name`, in lower case. Older
 * entries keep it only as a link called something like "GitHub"; other links
 * can point at anyone's repository, so they don't count.
 */
export function repositoriesOf(project: Pick<Project, 'repository' | 'links'>): string[] {
  const found = new Set<string>();
  const add = (value: string): void => {
    const cleaned = value.trim().replace(/\.git$/i, '').replace(/[.]+$/, '').toLowerCase();
    if (cleaned) found.add(cleaned);
  };
  if (project.repository) {
    add(project.repository);
    return [...found];
  }
  for (const link of project.links ?? []) {
    if (!SOURCE_LINK.test(link.label ?? '')) continue;
    for (const match of (link.url ?? '').matchAll(GITHUB_ADDRESS)) if (match[1]) add(match[1]);
  }
  return [...found];
}

/**
 * The addresses of projects that have been public and aren't any more (spec
 * 018, FR-027). One that was never announced isn't among them.
 */
export async function readWithdrawnProjects(payload: Payload): Promise<string[]> {
  // The main rows: a newer draft may already have another address.
  const { docs } = await payload.find({ collection: 'projects', depth: 0, pagination: false });
  return docs.flatMap(({ _status, announcedAt, slug }) => (_status !== 'published' && announcedAt && slug ? [slug] : []));
}

/** What the check needs to know. Drafts are read as they stand now. */
export async function readSiteContent(payload: Payload, mediaDir: string): Promise<SiteContent> {
  const published: PublishedPage[] = [];
  const unpublished: PublishedPage[] = [];
  const publicFiles = new Map<string, ProjectFile>();

  for (const collection of SITE_COLLECTIONS) {
    const { docs } = await payload.find({ collection, depth: 1, pagination: false });
    for (const doc of docs as Row[]) {
      const isPublic = doc._status === 'published';
      if (isPublic) filesUsedBy(doc, publicFiles);
      if (collection === 'merch' || !doc.slug) continue;
      const page = { collection, id: String(doc.id), title: titleOf(doc), slug: doc.slug };
      (isPublic ? published : unpublished).push(page);
    }
  }
  for (const slug of SITE_GLOBALS) {
    const doc = await payload.findGlobal({ slug, depth: 1 });
    if ((doc as { _status?: string })._status === 'published') filesUsedBy(doc, publicFiles);
  }

  // The newest version of every project: a draft's main row is only its first save.
  const { docs: latest } = await payload.find({
    collection: 'projects',
    depth: 1,
    draft: true,
    pagination: false,
  });
  const publicIds = new Set(published.filter((page) => page.collection === 'projects').map((page) => page.id));
  const isAnnounced = (project: Project): boolean =>
    publicIds.has(String(project.id)) || Boolean(project.announcedAt);

  // Announced projects own these already, so a draft that repeats one (a copy
  // of a live project, a shared repository) gives nothing away.
  const publicNames = new Set<string>();
  const publicRepositories = new Set<string>();
  const { docs: mainRows } = await payload.find({ collection: 'projects', depth: 0, pagination: false });
  const known = [...mainRows.filter((row) => row._status === 'published'), ...latest.filter(isAnnounced)];
  for (const project of known) {
    if (project.name) publicNames.add(project.name.trim());
    for (const repository of repositoriesOf(project)) publicRepositories.add(repository);
  }

  const unannounced: UnannouncedProject[] = latest
    .filter((project) => !isAnnounced(project))
    .map((project) => ({
      id: String(project.id),
      name: project.name && !publicNames.has(project.name.trim()) ? project.name : '',
      slug: project.slug ?? '',
      repositories: repositoriesOf(project).filter((repository) => !publicRepositories.has(repository)),
      nameAllowed: Boolean(project.nameAllowed),
      files: [...filesUsedBy(project)]
        .filter(([key]) => !publicFiles.has(key))
        .map(([, file]) => ({
          ...file,
          path: path.join(mediaDir, file.source === 'artwork' ? PRIVATE_ARTWORK_DIR : '', file.filename),
        })),
    }));

  // The newest slug of a draft too, so a page made from it is named properly.
  for (const project of latest) {
    if (!publicIds.has(String(project.id)) && project.slug) {
      unpublished.push({
        collection: 'projects',
        id: String(project.id),
        title: project.name ?? project.slug,
        slug: project.slug,
      });
    }
  }

  return { unannounced, published, unpublished };
}
