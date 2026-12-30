/**
 * How the Projects page is laid out (spec 018, FR-002 to FR-008): families in
 * a fixed order, large cards for projects with the homepage switch on, rows for
 * the rest, and the archive at the end.
 */
import { publicScreenshot, type ArtworkImage } from '@/lib/cms/public-artwork';
import type { Project } from '@/payload-types';

import { byOrder, projectEntry, type ProjectEntry } from './entry';
import { FAMILY_SECTIONS, PROJECT_FAMILIES, type ProjectFamily } from './families';

export interface ProjectCard extends ProjectEntry {
  /** Beside the words of a card that has a row to itself. */
  screenshot: ArtworkImage | null;
}

export interface FamilyGroup {
  /** Its address on the page, `/projects#developer-tools`. */
  id: ProjectFamily;
  /** On its filter button. */
  label: string;
  title: string;
  intro: string;
  cards: ProjectCard[];
  rows: ProjectEntry[];
  /** The rows' own heading, when there are cards above them. */
  rowsTitle: string | null;
}

export interface ProjectsList {
  families: FamilyGroup[];
  /** Published without a family. */
  others: ProjectEntry[];
  archive: ProjectEntry[];
}

const screenshotOf = (project: Project): ArtworkImage | null =>
  project.picture?.kind === 'screenshot' ? (publicScreenshot(project.picture.screenshot)?.image ?? null) : null;

const isArchived = (project: Project): boolean => project.lifecycle === 'archived';

export function projectsList(projects: readonly Project[]): ProjectsList {
  const sorted = [...projects].sort(byOrder);
  const current = sorted.filter((project) => !isArchived(project));
  const families = FAMILY_SECTIONS.flatMap(({ id, title, intro, more }): FamilyGroup[] => {
    const members = current.filter((project) => project.family === id);
    if (members.length === 0) return [];
    const large = members.filter((project) => project.onHomepage);
    return [
      {
        id,
        label: PROJECT_FAMILIES[id],
        title,
        intro,
        cards: large.map((project) => ({
          ...projectEntry(project),
          // Only a card with a row to itself has room for one.
          screenshot: large.length === 1 ? screenshotOf(project) : null,
        })),
        rows: members.filter((project) => !project.onHomepage).map(projectEntry),
        rowsTitle: large.length > 0 ? more : null,
      },
    ];
  });
  return {
    families,
    others: current.filter((project) => !project.family).map(projectEntry),
    archive: sorted.filter(isArchived).map(projectEntry),
  };
}

/** The next project after this one that is still current, or none after the last (FR-021). */
export function nextProject(projects: readonly Project[], project: Project): Project | null {
  return (
    projects
      .filter((other) => other.id !== project.id && !isArchived(other) && byOrder(project, other) < 0)
      .sort(byOrder)[0] ?? null
  );
}
