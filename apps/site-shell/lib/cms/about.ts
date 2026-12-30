/** What the About page, the menu and a post's author are given (spec 019). */
import { cache } from 'react';

import { NO_ABOUT, type AboutLinks } from '@/lib/about/links';
import { aboutLinks, aboutPage, authorOf, type AboutPage, type Author } from '@/lib/about/page';
import type { About } from '@/payload-types';

import { getCms } from './payload';
import { getPublishedProjects } from './projects';

/** Once for each request, though the menu, the footer and the page all ask. */
const getPublishedAbout = cache(async (): Promise<About | null> => {
  const cms = await getCms();
  const about = await cms.findGlobal({ slug: 'about', depth: 1 });
  return about._status === 'published' ? about : null;
});

/**
 * The CMS server's image is built without a database. Only its "not found" page
 * is made then, and that one goes without the links.
 */
const hasNoDatabase = (): boolean =>
  process.env.NEXT_PHASE === 'phase-production-build' && process.env.STATIC_EXPORT !== '1';

export async function getAboutLinks(): Promise<AboutLinks> {
  if (hasNoDatabase()) return NO_ABOUT;
  const about = await getPublishedAbout();
  return about ? aboutLinks(about) : NO_ABOUT;
}

export async function getAuthor(): Promise<Author | null> {
  const about = await getPublishedAbout();
  return about && authorOf(about);
}

export async function getAboutPage(): Promise<AboutPage | null> {
  const about = await getPublishedAbout();
  return about && aboutPage(about, await getPublishedProjects());
}

/** Only for the preview, after it has checked that the person is signed in. */
export async function getAboutDraft(): Promise<AboutPage> {
  const cms = await getCms();
  const about = await cms.findGlobal({ slug: 'about', draft: true, depth: 1 });
  return aboutPage(about, await getPublishedProjects());
}
