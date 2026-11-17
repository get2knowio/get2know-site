/**
 * CMS view-model adapters (T027). Map Payload documents to the exact view
 * models the existing `(site)` pages/components already consume (from the MDX
 * era), so pages change only their data source — not their markup. This keeps
 * the static render identical (US2 parity gate) while sourcing from the CMS.
 */
import type { Post, Project } from '@/payload-types';
import type { BlogIndexEntry, ProcessedImage } from '@/lib/mdx/types';
import type {
  ProcessedImage as ProjectImage,
  ProjectCardModel,
  ProjectDetailModel,
  ProjectLink,
} from '@/lib/projects/types';

import { resolveMedia } from './media';
import { getPostBySlug, getPublishedPosts } from './posts';
import { getProjectBySlug, getPublishedProjects } from './projects';

/** Format an ISO date the same way the MDX loader did (UTC, "May 2, 2020"). */
function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Convert a Payload media relationship to the frontend `ProcessedImage` shape. */
export function toProcessedImage(ref: unknown): ProcessedImage | null {
  const media = resolveMedia(ref as Parameters<typeof resolveMedia>[0]);
  if (!media || !media.url) return null;
  return {
    src: media.url,
    width: media.width,
    height: media.height,
    alt: media.alt,
    ...(media.blurDataURL ? { blurDataURL: media.blurDataURL } : {}),
    ...(media.srcSet ? { srcSet: media.srcSet } : {}),
  };
}

/** Blog index entries from the CMS (published only, newest-first). */
export async function getCmsPostsForIndex(): Promise<BlogIndexEntry[]> {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({
    slug: post.slug,
    title: post.title || 'Untitled Post',
    formattedDate: formatDate(post.date),
    rawDate: post.date.slice(0, 10),
    summary: post.description ?? '',
    url: `/blog/${post.slug}`,
    heroImage: toProcessedImage(post.hero?.image),
  }));
}

/** Full blog post view model + Lexical body for the post route. */
export interface CmsPostPage {
  slug: string;
  title: string;
  formattedDate: string;
  rawDate: string;
  description: string;
  heroImage: ProcessedImage | null;
  body: Post['body'];
}

/**
 * `draft: true` returns the latest draft version rather than the published
 * record, for in-CMS Live Preview (FR-016).
 *
 * The distinction is not cosmetic: a `draft: true` save appends a version row
 * and leaves the main record untouched, so a post edited but never published
 * renders its last *published* state — or 404s if it never had one. Preview is
 * the only way to see current content without publishing it.
 *
 * Safe for the static export by construction: it runs server-side only, and
 * `generateStaticParams` enumerates published slugs alone.
 */
export async function getCmsPostPage(
  slug: string,
  draft = false,
): Promise<CmsPostPage | null> {
  const post = await getPostBySlug(slug, draft);
  if (!post) return null;
  return {
    slug: post.slug,
    title: post.title || 'Untitled Post',
    formattedDate: formatDate(post.date),
    rawDate: post.date.slice(0, 10),
    description: post.description ?? '',
    heroImage: toProcessedImage(post.hero?.image),
    body: post.body,
  };
}

/** Project cards from the CMS (published, ordered), matching the loader shape. */
export async function getCmsProjectCards(
  opts: { tier?: 'core' | 'side-quest'; maxTags?: number } = {},
): Promise<ProjectCardModel[]> {
  const { tier, maxTags = 3 } = opts;
  const projects = await getPublishedProjects();
  const filtered = tier ? projects.filter((p) => (p.tier ?? 'core') === tier) : projects;
  return filtered.map((project) => ({
    slug: project.slug,
    name: project.name,
    summary: project.summary,
    tags: (project.tags ?? []).map((t) => t.tag).slice(0, maxTags),
    href: `/projects/${project.slug}`,
  }));
}

/** Full project detail view model + Lexical `details` for the detail route. */
export interface CmsProjectDetail {
  model: ProjectDetailModel;
  details: Project['details'];
}

export async function getCmsProjectDetail(
  slug: string,
  draft = false,
): Promise<CmsProjectDetail | null> {
  const project = await getProjectBySlug(slug, draft);
  if (!project) return null;

  const links: ProjectLink[] = (project.links ?? []).map((l) => ({
    label: l.label,
    url: l.url,
    type: l.type ?? 'secondary',
  }));
  const resolved = toProcessedImage(project.hero?.image);
  let image: ProjectImage | undefined;
  if (resolved) {
    image = { src: resolved.src, width: resolved.width, height: resolved.height, alt: resolved.alt };
    if (resolved.blurDataURL) image.blurDataURL = resolved.blurDataURL;
    if (resolved.srcSet) image.srcSet = resolved.srcSet;
  }

  const model: ProjectDetailModel = {
    slug: project.slug,
    name: project.name,
    summary: project.summary,
    details: '', // rendered from Lexical via <ProjectLexicalContent>, not this field
    tags: (project.tags ?? []).map((t) => t.tag),
    links,
    primaryLink: links.find((l) => l.type === 'primary') ?? null,
    secondaryLinks: links.filter((l) => l.type !== 'primary'),
    hasImage: Boolean(image),
  };
  if (project.status) model.status = project.status;
  if (project.tier) model.tier = project.tier;
  if (typeof project.order === 'number') model.order = project.order;
  if (image) model.image = image;

  return { model, details: project.details };
}
