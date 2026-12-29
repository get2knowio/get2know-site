import type { Project } from '@/payload-types';

import { getCms } from './payload';
import { readPublishedIds, withPublishedLinks } from './published-links';

/** Published projects, ordered by `order` asc then name (contracts/content-model.md). */
export async function getPublishedProjects(): Promise<Project[]> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'projects',
    where: { _status: { equals: 'published' } },
    sort: ['order', 'name'],
    depth: 2,
    limit: 0,
    pagination: false,
  });
  return withPublishedLinks(docs, await readPublishedIds(cms));
}

/**
 * A single project by slug. `draft: true` returns the latest draft for in-CMS
 * preview (FR-016). See `getPostBySlug` for why the published filter is
 * explicit instead of relying on collection access control.
 */
export async function getProjectBySlug(slug: string, draft = false): Promise<Project | null> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'projects',
    where: draft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    draft,
    depth: 2,
    limit: 1,
    pagination: false,
  });
  const doc = docs[0] ?? null;
  // A preview is only for someone signed in, so it keeps links to other drafts.
  return doc && !draft ? withPublishedLinks(doc, await readPublishedIds(cms)) : doc;
}

export async function getProjectSlugs(): Promise<string[]> {
  const projects = await getPublishedProjects();
  return projects.map((p) => p.slug);
}
