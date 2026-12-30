import { render, screen, within } from '@testing-library/react';

import { AboutView } from '@/components/about/AboutView';
import { aboutLinks, aboutPage, authorOf } from '@/lib/about/page';
import { getNavigationLinks } from '@/lib/navigation';
import { getSiteShellLayout } from '@/lib/site-shell';
import type { About, Project } from '@/payload-types';

const project = (name: string, more: Partial<Project> = {}): Project =>
  ({ id: 1, name, slug: name.toLowerCase(), family: 'developer-tools', _status: 'published', ...more }) as Project;

const about = (more: Partial<About> = {}): About => ({ id: 1, headline: 'Lamps for everyone.', _status: 'published', ...more });

const FULL = about({
  introduction: 'We make lamps.',
  belief: 'Light should be easy.',
  principles: [
    { title: 'Bright', text: 'Not dim.' },
    { title: 'Kind', text: 'Not harsh.' },
  ],
  families: {
    developerTools: { title: 'Tools', description: 'For makers.' },
    selfHostedInfrastructure: { description: 'For homes.' },
    applications: {},
  },
  founder: {
    name: 'Ada Wren',
    role: 'Keeper of lamps',
    biography: 'Ada keeps lamps.',
    quote: 'Let there be light.',
    links: [{ label: 'Elsewhere', url: 'https://example.org' }],
  },
  contact: { heading: 'Write', text: 'Any time.', buttonLabel: 'Send a letter', buttonUrl: 'mailto:ada@example.org' },
});

describe('the About page (spec 019)', () => {
  it('shows everything that is filled in, in order', () => {
    render(<AboutView about={aboutPage(FULL, [project('Tidepool', { order: 2 }), project('Lantern', { order: 1, color: 'coral' })])} />);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'Lamps for everyone.',
      'Light should be easy.',
      'Bright',
      'Kind',
      'One studio, three kinds of work, many independent projects.',
      'Tools',
      'Self-hosted infrastructure',
      'Ada Wren',
      'Write',
    ]);
    const projects = within(screen.getByRole('list', { name: 'Developer tools: projects' })).getAllByRole('link');
    expect(projects.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Lantern', '/projects/lantern'],
      ['Tidepool', '/projects/tidepool'],
    ]);
    expect(screen.getByText('“Let there be light.”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Send a letter/ })).toHaveAttribute('href', 'mailto:ada@example.org');
    expect(screen.getByRole('link', { name: /get2knowio on GitHub/ })).toBeInTheDocument();
  });

  it('is only its headline when that is all there is', () => {
    render(<AboutView about={aboutPage(about({ introduction: ' ', founder: { role: 'Nobody' }, contact: { buttonLabel: 'Go' } }), [])} />);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('leaves archived projects out of the families', () => {
    const [tools] = aboutPage(FULL, [project('Oldmill', { lifecycle: 'archived' })]).families;
    expect(tools?.projects).toEqual([]);
  });

  it('is linked while it is published, and its founder while there is one', () => {
    const paths = (links: ReturnType<typeof aboutLinks>) => [
      ...getNavigationLinks(links).map(({ path }) => path),
      ...getSiteShellLayout(links).footer.groups.flatMap((group) => group.links.map(({ href }) => href)),
    ];
    const aboutOnes = (links: ReturnType<typeof aboutLinks>) => paths(links).filter((path) => path.startsWith('/about'));
    expect(aboutOnes(aboutLinks(FULL))).toEqual(['/about', '/about', '/about#founder']);
    expect(getNavigationLinks(aboutLinks(FULL)).map(({ label }) => label)).toEqual(['Projects', 'Blog', 'About', 'GitHub']);
    expect(aboutOnes(aboutLinks(about()))).toEqual(['/about', '/about']);
    expect(aboutOnes(aboutLinks({ ...FULL, _status: 'draft' }))).toEqual([]);
  });

  it('names the author of every post, or nobody', () => {
    expect(authorOf(FULL)).toEqual({ name: 'Ada Wren', role: 'Keeper of lamps', portrait: null });
    expect(authorOf(about())).toBeNull();
  });
});
