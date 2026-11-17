/**
 * The rendered project detail body, shared by the published route
 * (`/projects/[slug]`) and the CMS draft-preview route
 * (`/preview/projects/[slug]`) so an author previews the exact markup visitors
 * get (FR-016).
 */

import ProjectDetailClient from '@/components/projects/ProjectDetailClient';
import ProjectLexicalContent from '@/components/projects/ProjectLexicalContent';
import { getProjectColor } from '@/lib/projects/colors';
import type { CmsProjectDetail } from '@/lib/cms/view-models';

export interface ProjectDetailViewProps {
  detail: CmsProjectDetail;
  /** Marks the page as a draft render — for styling/automation hooks. */
  preview?: boolean;
}

export function ProjectDetailView({ detail, preview = false }: ProjectDetailViewProps) {
  const colorVar = getProjectColor(detail.model.slug);

  return (
    <main className="space-y-6" {...(preview ? { 'data-preview': '' } : {})}>
      <ProjectDetailClient project={detail.model}>
        <ProjectLexicalContent data={detail.details} colorVar={colorVar} />
      </ProjectDetailClient>
    </main>
  );
}
