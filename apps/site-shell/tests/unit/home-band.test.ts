import { publicLogo, publicScreenshot } from '@/lib/cms/public-artwork';
import { artworkForBand, homepageProjects, projectTab, spokenHeading, whatsNextTab } from '@/lib/home/band';
import type { Artwork, Project } from '@/payload-types';

const artwork = (id: number, kind: 'logo' | 'screenshot', filename: string, width = 1600): Artwork =>
  ({ id, kind, filename, width, height: 1000, alt: kind === 'screenshot' ? 'Six cards' : null }) as Artwork;

const lantern = {
  id: 1,
  slug: 'lantern',
  name: 'Lantern',
  summary: 'Persistent workspaces.',
  phrase: 'workshop',
  color: 'coral',
  family: 'developer-tools',
  onHomepage: true,
  order: 2,
  picture: { kind: 'terminal', terminal: '$ lantern up\n  ok\n\n' },
} as Project;

describe('the homepage band (spec 017)', () => {
  it('gives a tab to homepage projects only, in the CMS’s order, unnumbered ones last by name', () => {
    const project = (name: string, order: number | null, onHomepage = true) => ({ name, order, onHomepage });
    const names = homepageProjects([
      project('Wren', null),
      project('Tidepool', 3),
      project('Hidden', 0, false),
      project('Quillwork', 1),
      project('Lantern', 1),
      project('Aster', null),
    ]).map(({ name }) => name);
    expect(names).toEqual(['Lantern', 'Quillwork', 'Tidepool', 'Aster', 'Wren']);
  });

  it('fills a tab from the entry', () => {
    const tab = projectTab(lantern);
    expect(tab).toMatchObject({
      id: 'lantern',
      name: 'Lantern',
      family: 'Developer tools',
      ground: { ground: '#FFA28F', text: '#173039' },
      line: 'Persistent workspaces.',
      link: { href: '/projects/lantern', label: 'Lantern', logo: null },
      picture: { kind: 'terminal', code: '$ lantern up\n  ok' },
    });
    expect(spokenHeading(tab.heading)).toBe('get to know your workshop.');
  });

  it('copes with a draft that has only a name', () => {
    const tab = projectTab({ id: 2, slug: 'tidepool', name: 'Tidepool', summary: '' } as Project, true);
    expect(tab).toMatchObject({ isDraft: true, family: null, picture: null, ground: { ground: '#173039' } });
  });

  it('draws "get 2 know" as lettering in What’s next, and says it as a sentence', () => {
    const tab = whatsNextTab();
    expect(tab.heading).toMatchObject({ hasMark: true, words: "what's next." });
    expect(spokenHeading(tab.heading)).toBe("get to know what's next.");
    expect(tab.link).toEqual({ href: '/rss.xml', label: 'Follow by RSS', logo: null });

    const own = whatsNextTab({ headline: 'More soon.', line: null, linkLabel: 'RSS', linkUrl: null });
    expect(own.heading).toMatchObject({ hasMark: false, words: 'More soon.' });
    expect(own).toMatchObject({ line: null, link: null });
  });
});

describe('artwork on the homepage (spec 017, FR-015)', () => {
  it('makes a phone and a desktop size, never larger than the original', () => {
    const shot = publicScreenshot(artwork(1, 'screenshot', 'lantern home (1).png'), true);
    expect(shot?.copies.map(({ to, width }) => [to, width])).toEqual([
      ['720/lantern home (1).png.webp', 720],
      ['1440/lantern home (1).png.webp', 1440],
    ]);
    expect(shot?.image.src).toBe('/artwork/1440/lantern%20home%20%281%29.png.webp');
    expect(shot?.image.srcSet).toContain('/artwork/720/lantern%20home%20%281%29.png.webp 720w, ');
    expect(publicScreenshot(artwork(1, 'screenshot', 'a.png', 600), true)?.copies).toHaveLength(1);
  });

  it('reads the original through the signed-in address while the CMS serves the page', () => {
    expect(publicLogo(artwork(1, 'logo', 'lantern.svg'), 'Lantern', false)?.image.src).toBe(
      '/api/artwork/file/lantern.svg',
    );
  });

  it('takes only what the shown pictures of homepage projects need', () => {
    const picture = { kind: 'screenshot', screenshot: artwork(1, 'screenshot', 'shown.png') } as const;
    const files = artworkForBand([
      { ...lantern, logo: artwork(2, 'logo', 'lantern.svg'), picture },
      { ...lantern, picture: { ...picture, kind: 'terminal', screenshot: artwork(3, 'screenshot', 'kept-back.png') } },
      { ...lantern, onHomepage: false, logo: artwork(4, 'logo', 'not-on-homepage.svg') },
    ]).map(({ from }) => from);
    expect(new Set(files)).toEqual(new Set(['lantern.svg', 'shown.png']));
  });
});
