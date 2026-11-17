import type { Merch } from '@/payload-types';

import { getCms } from './payload';

/** Published merch, ordered by sortOrder asc (contracts/content-model.md). */
export async function getPublishedMerch(): Promise<Merch[]> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'merch',
    where: { _status: { equals: 'published' } },
    sort: 'sortOrder',
    depth: 2,
    limit: 0,
    pagination: false,
  });
  return docs;
}

export async function getMerchBySlug(slug: string, draft = false): Promise<Merch | null> {
  const cms = await getCms();
  const { docs } = await cms.find({
    collection: 'merch',
    where: { slug: { equals: slug } },
    draft,
    depth: 2,
    limit: 1,
    pagination: false,
  });
  return docs[0] ?? null;
}

export async function getMerchSlugs(): Promise<string[]> {
  const merch = await getPublishedMerch();
  return merch.map((m) => m.slug);
}
