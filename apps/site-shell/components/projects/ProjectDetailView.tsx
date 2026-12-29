/**
 * The rendered project detail body, shared by the published route
 * (`/projects/[slug]`) and the CMS draft-preview route
 * (`/preview/projects/[slug]`) so an author previews the exact markup visitors
 * get (FR-016).
 */

import ProjectDetailClient from '@/components/projects/ProjectDetailClient';
import { RichText } from '@/components/ui/RichText';
import type { CmsProjectDetail } from '@/lib/cms/view-models';

import ClimaxFlowDiagram from './ClimaxFlowDiagram';
import MaverickFlowDiagram from './MaverickFlowDiagram';
import MaverickInnovations from './MaverickInnovations';

/** What a `projectDiagram` block can name. The CMS stores these names. */
const DRAWINGS = { ClimaxFlowDiagram, MaverickFlowDiagram, MaverickInnovations };

export interface ProjectDetailViewProps {
  detail: CmsProjectDetail;
  /** Marks the page as a draft render — for styling/automation hooks. */
  preview?: boolean;
}

export function ProjectDetailView({ detail, preview = false }: ProjectDetailViewProps) {
  return (
    <div className="g2k-container site-page" {...(preview ? { 'data-preview': '' } : {})}>
      <ProjectDetailClient project={detail.model}>
        <RichText data={detail.details} linksInNewTab drawings={DRAWINGS} />
      </ProjectDetailClient>
    </div>
  );
}
