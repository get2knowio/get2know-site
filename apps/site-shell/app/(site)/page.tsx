import { FeaturedProjects } from '@/components/FeaturedProjects';
import { LatestPosts } from '@/components/LatestPosts';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { WorkbenchProjects } from '@/components/WorkbenchProjects';
import { getCmsPostsForIndex } from '@/lib/cms/view-models';
import { getProjectSlugs } from '@/lib/cms/projects';
import { featuredProjects } from '@/lib/projects/featured';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';

const OPENING = ['Tools for builders.', 'Infra for independence.', 'Apps for everyday life.'];

export default async function Home() {
  // Server image (no DB at build) renders on-demand; the static export prerenders.
  await deferToRuntimeUnlessStaticExport();
  const latestPosts = (await getCmsPostsForIndex()).slice(0, 4);
  const featured = featuredProjects(await getProjectSlugs());

  return (
    <div className="g2k-container site-page">
      <SectionHeading
        as="h1"
        eyebrow="An independent technology studio"
        title={OPENING.map((line) => (
          <span key={line} className="site-hero__line">
            {line}{' '}
          </span>
        ))}
      />
      <FeaturedProjects projects={featured} />
      <WorkbenchProjects />
      <LatestPosts posts={latestPosts} />
    </div>
  );
}
