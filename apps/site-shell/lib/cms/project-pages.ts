/** What the Projects page and each project's page are given (spec 018). */
import type { BandTab } from '@/lib/home/band';
import { gitHubFacts } from '@/lib/projects/github';
import { projectsList, type ProjectsList } from '@/lib/projects/list';
import { projectPage, type ProjectPage } from '@/lib/projects/page';

import { getWhatsNext } from './homepage';
import { getPublishedPosts } from './posts';
import { getProjectBySlug, getPublishedProjects } from './projects';

export async function getProjectsPage(): Promise<{ list: ProjectsList; whatsNext: BandTab }> {
  return { list: projectsList(await getPublishedProjects()), whatsNext: await getWhatsNext() };
}

/** `draft` is only for the preview, after it has checked that the person is signed in. */
export async function getProjectPage(slug: string, draft = false): Promise<ProjectPage | null> {
  const project = await getProjectBySlug(slug, draft);
  if (!project) return null;
  const repository = project.repository?.trim();
  return projectPage(project, {
    projects: await getPublishedProjects(),
    posts: await getPublishedPosts(),
    whatsNext: await getWhatsNext(),
    gitHub: repository ? await gitHubFacts(repository) : null,
  });
}
