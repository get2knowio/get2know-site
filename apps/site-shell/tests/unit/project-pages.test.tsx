import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ProjectPageView } from '@/components/projects/ProjectPageView';
import { ProjectsView } from '@/components/projects/ProjectsView';
import { whatsNextTab } from '@/lib/home/band';
import { nextProject, projectsList } from '@/lib/projects/list';
import { hasWords, projectPage } from '@/lib/projects/page';
import type { Post, Project } from '@/payload-types';

const project = (name: string, more: Partial<Project> = {}): Project =>
  ({
    id: name.length * 100 + name.charCodeAt(0),
    name,
    slug: name.toLowerCase(),
    summary: `About ${name}.`,
    _status: 'published',
    ...more,
  }) as Project;

const large = { onHomepage: true, color: 'coral', phrase: 'workshop' } as const;
const lantern = project('Lantern', { ...large, family: 'developer-tools', order: 1 });
const tidepool = project('Tidepool', { ...large, family: 'self-hosted-infrastructure', color: 'mint', order: 2 });
const moonquay = project('Moonquay', { family: 'developer-tools', color: 'lilac', order: 3 });
const oldmill = project('Oldmill', { family: 'applications', lifecycle: 'archived', order: 4 });
const wren = project('Wren');
const ALL = [wren, oldmill, moonquay, tidepool, lantern];

const words = (text: string): Project['details'] =>
  ({ root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text }] }] } }) as never;

describe('the Projects page (spec 018)', () => {
  it('puts homepage projects on cards, others in rows, and archived ones only in the archive', () => {
    const { families, others, archive } = projectsList(ALL);
    expect(families.map(({ id, cards, rows, rowsTitle }) => [id, cards.map((c) => c.name), rows.map((r) => r.name), rowsTitle])).toEqual([
      ['developer-tools', ['Lantern'], ['Moonquay'], 'More developer tools'],
      ['self-hosted-infrastructure', ['Tidepool'], [], 'More self-hosted infrastructure'],
    ]);
    expect(others.map(({ name }) => name)).toEqual(['Wren']);
    expect(archive.map(({ name }) => name)).toEqual(['Oldmill']);
  });

  it('shows one family when its button is picked, says so, and brings the rest back', async () => {
    const user = userEvent.setup();
    render(<ProjectsView list={projectsList(ALL)} whatsNext={whatsNextTab()} />);
    const names = () => screen.getAllByRole('link').map((link) => link.textContent);
    expect(names()).toEqual(['Lantern', 'Moonquay', 'Tidepool', 'Wren', 'Oldmill', 'Follow by RSS']);

    await user.click(screen.getByRole('button', { name: 'Self-hosted infrastructure' }));
    expect(names()).toEqual(['Tidepool', 'Follow by RSS']);
    expect(screen.getByText('Showing 1 project in Self-hosted infrastructure.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'All projects' }));
    expect(names()).toHaveLength(6);
  });

  it('has no buttons for one family, and still ends with What’s next when there is nothing', () => {
    const { rerender } = render(<ProjectsView list={projectsList([lantern, moonquay])} whatsNext={whatsNextTab()} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<ProjectsView list={projectsList([])} whatsNext={whatsNextTab()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent("get to know what's next.");
  });
});

describe('a project’s page (spec 018)', () => {
  const full = project('Lantern', {
    ...large,
    family: 'developer-tools',
    lifecycle: 'preview',
    order: 1,
    links: [
      { label: 'Docs', url: 'https://example.org/docs', type: 'secondary' },
      { label: 'GitHub', url: 'https://github.com/example-org/lantern', type: 'primary' },
    ],
    whatItDoes: { heading: 'A calmer workshop.', lead: 'All of it yours.', benefits: [{ title: 'One place', text: 'For every tool.' }] },
    howItWorks: { steps: [{ title: 'Light it', text: 'Once.' }, { title: 'You decide', text: 'Always.' }] },
    gettingStarted: { steps: [{ text: 'Install it.' }], code: '$ lantern up\n\n' },
    repository: 'example-org/lantern',
    runsOn: 'Your own hardware',
    details: words('The long story.'),
    tags: [{ tag: 'made-up' }],
    related: [{ project: moonquay, note: 'Keeps the parts.' }],
  } as Partial<Project>);
  const posts = ['2026-04-01', '2026-03-01', '2026-02-01', '2026-01-01'].map(
    (date) => ({ slug: date, title: `Post of ${date}`, date, projects: [{ id: full.id }] }) as Post,
  );
  const gitHub = {
    release: { name: 'v1.2.0-rc.1', date: '2026-12-01T10:00:00Z', url: 'https://github.com/example-org/lantern/releases/tag/v1', isPreRelease: true },
    license: 'MIT',
    readAt: '2026-12-30T12:00:00Z',
  };

  it('shows every section in order, with the facts and what is related', () => {
    const page = projectPage(full, { projects: ALL, posts, gitHub });
    const { container } = render(<ProjectPageView project={page} />);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'A calmer workshop.',
      'How it works',
      'Getting started',
      'At a glance',
      'Technologies',
      'Works well with',
      'From the blog',
      'Next project',
    ]);
    expect(screen.getAllByRole('link').filter((a) => a.classList.contains('g2k-btn')).map((a) => a.textContent)).toEqual([
      'GitHub (opens in a new tab)',
      'Docs (opens in a new tab)',
    ]);
    const facts = within(screen.getByRole('complementary', { name: 'At a glance' }));
    expect(facts.getByText('December 1, 2026, pre-release')).toBeInTheDocument();
    expect(facts.getByText('Read from GitHub on December 30, 2026')).toBeInTheDocument();
    expect(screen.getByText('Keeps the parts.')).toBeInTheDocument();
    expect(screen.getAllByText(/^Post of/)).toHaveLength(3);
    // Its color is on the band, the last step and the menu's logo. The next box has its own.
    const grounds = [...container.querySelectorAll<HTMLElement>('.g2k-ground')].map((el) => el.style.getPropertyValue('--pick'));
    expect(grounds).toEqual(['#FFA28F', '#FFA28F', '#8DEFC5']);
    expect(container.querySelector('style')).toHaveTextContent(':root{--pick:#FFA28F;--pick-ink:#173039}');
  });

  it('leaves out what is empty, in the studio’s color without one of its own', () => {
    const { container } = render(<ProjectPageView project={projectPage(wren, { projects: ALL, posts: [], gitHub: null })} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Wren');
    expect(screen.getAllByRole('heading', { level: 2 })).toEqual([screen.getByText("get to know what's next.").closest('h2')]);
    expect(container.querySelector('style')).toBeNull();
  });

  it('goes without release and license when GitHub has none, and doesn’t claim to have asked', () => {
    render(<ProjectPageView project={projectPage(full, { projects: ALL, posts, gitHub: null })} />);
    const facts = within(screen.getByRole('complementary', { name: 'At a glance' }));
    expect(facts.getAllByRole('term').map((term) => term.textContent)).toEqual(['Repository', 'Status', 'Runs on']);
    expect(facts.queryByText(/GitHub on/)).toBeNull();
  });

  it('goes on to the next current project in order, and after the last to none', () => {
    expect(nextProject(ALL, lantern)?.name).toBe('Tidepool');
    expect(nextProject(ALL, moonquay)?.name).toBe('Wren');
    expect(nextProject(ALL, wren)).toBeNull();
  });

  it('knows an empty write-up from one with only a diagram in it', () => {
    expect(hasWords(null)).toBe(false);
    expect(hasWords(words(' '))).toBe(false);
    expect(hasWords({ root: { type: 'root', children: [{ type: 'block', fields: {} }] } } as never)).toBe(true);
  });
});
