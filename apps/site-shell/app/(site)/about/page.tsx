/**
 * The About page (spec 019). While it isn't published there is no such page:
 * the export leaves this folder out (scripts/build-static.ts), and the CMS
 * server answers "not found".
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { AboutView } from '@/components/about/AboutView';
import { getAboutPage } from '@/lib/cms/about';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  await deferToRuntimeUnlessStaticExport();
  const about = await getAboutPage();
  if (!about) return {};
  return buildPageMetadata({ title: 'About', description: about.introduction ?? about.headline }, '/about');
}

export default async function AboutRoute() {
  await deferToRuntimeUnlessStaticExport();
  const about = await getAboutPage();
  if (!about) notFound();
  return <AboutView about={about} />;
}
