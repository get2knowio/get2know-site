import { HeroSection } from '@/components/HeroSection';
import { FeaturedProjects } from '@/components/FeaturedProjects';
import { WorkbenchProjects } from '@/components/WorkbenchProjects';
import { getCmsPostsForIndex } from '@/lib/cms/view-models';
import { getProjectSlugs } from '@/lib/cms/projects';
import { featuredProjects } from '@/lib/projects/featured';
import { LatestPosts } from '@/components/LatestPosts';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';

export default async function Home() {
  // Server image (no DB at build) renders on-demand; the static export prerenders.
  await deferToRuntimeUnlessStaticExport();
  const latestPosts = (await getCmsPostsForIndex()).slice(0, 4);
  const featured = featuredProjects(await getProjectSlugs());

  return (
    <div className="space-y-12">
      <HeroSection />
      <FeaturedProjects projects={featured} />
      <WorkbenchProjects />
      <LatestPosts posts={latestPosts} />
    </div>
  );
}
