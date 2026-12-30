/**
 * What the pages show of one project wherever it is named: a card, a row, a
 * box (spec 018). Made from its CMS entry, and holding nothing else of it, so
 * nothing else can end up in a page's data.
 */
import { publicLogo, type ArtworkImage } from '@/lib/cms/public-artwork';
import { groundOf, type Ground } from '@/lib/design/project-palette';
import type { Project } from '@/payload-types';

export interface ProjectEntry {
  slug: string;
  href: string;
  name: string;
  summary: string;
  lifecycle: Project['lifecycle'];
  /** Finishes "get 2 know your…", without the full stop. */
  phrase: string | null;
  /** The studio's, for a project without a color. */
  ground: Ground;
  hasColor: boolean;
  logo: ArtworkImage | null;
  /** Only ever true in a preview. */
  isDraft: boolean;
}

export const projectEntry = (project: Project): ProjectEntry => ({
  slug: project.slug,
  href: `/projects/${project.slug}`,
  name: project.name,
  summary: project.summary,
  lifecycle: project.lifecycle ?? null,
  phrase: project.phrase?.trim() || null,
  ground: groundOf(project.color),
  hasColor: Boolean(project.color),
  logo: publicLogo(project.logo, project.name)?.image ?? null,
  isDraft: project._status !== 'published',
});

type Ordered = Pick<Project, 'name' | 'order'>;

/** The CMS's order. Projects without a number come last, by name. */
export const byOrder = (a: Ordered, b: Ordered): number =>
  // Without a number, both are Infinity, and `||` goes on from NaN to the name.
  (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name, 'en');
