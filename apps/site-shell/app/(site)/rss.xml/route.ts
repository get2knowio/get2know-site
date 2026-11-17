import { getPublishedPosts } from '@/lib/cms/posts';
import { buildCanonicalUrl, getGlobalSEOConfig } from '@/lib/seo';

// RSS 2.0 feed (T031). `output: export` requires route handlers to be force-static,
// so this is always prerendered. The static export (STATIC_EXPORT=1, has a DB) bakes
// the real feed; the CMS server image builds with no DB, so there it bakes an empty
// feed — the public feed is the Amplify one, not the editing server's. Reads only
// published posts (newest-first) so drafts never appear (FR-018/FR-003).
export const dynamic = 'force-static';

const XML_ESCAPES: Record<string, string> = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  "'": '&apos;',
  '"': '&quot;',
};

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (ch) => XML_ESCAPES[ch] ?? ch);
}

export async function GET(): Promise<Response> {
  const config = getGlobalSEOConfig();
  // No DB during the CMS server image build — bake an empty feed there.
  const posts = process.env.STATIC_EXPORT === '1' ? await getPublishedPosts() : [];
  const site = config.canonicalHost.replace(/\/$/, '');
  const feedUrl = buildCanonicalUrl('/rss.xml');

  const items = posts
    .map((post) => {
      const url = buildCanonicalUrl(`/blog/${post.slug}`);
      const pubDate = new Date(post.date).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(post.description ?? '')}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(config.siteName)}</title>
    <link>${site}</link>
    <description>${escapeXml(config.defaultDescription)}</description>
    <language>en-us</language>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
