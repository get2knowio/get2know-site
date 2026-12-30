import { HomeView } from '@/components/home/HomeView';
import { getHomepage } from '@/lib/cms/homepage';
import { deferToRuntimeUnlessStaticExport } from '@/lib/cms/render-mode';

export default async function Home() {
  // Server image (no DB at build) renders on-demand; the static export prerenders.
  await deferToRuntimeUnlessStaticExport();
  return <HomeView {...await getHomepage()} />;
}
