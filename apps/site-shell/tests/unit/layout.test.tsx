import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';
import { getNavigationLinks } from '@/lib/navigation';
import { getSiteShellLayout } from '@/lib/site-shell';

let pathname = '/';
jest.mock('next/navigation', () => ({ usePathname: () => pathname }));

const links = getNavigationLinks();
const menu = () => screen.getByRole('navigation', { name: 'Primary' });

describe('menu', () => {
  beforeEach(() => {
    pathname = '/';
  });

  it('has the logo, then Projects, Blog and GitHub in that order', () => {
    render(<SiteHeader links={links} />);
    expect(screen.getByRole('link', { name: 'get2know.io, home' })).toHaveAttribute('href', '/');
    expect(within(menu()).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/projects',
      '/blog',
      'https://github.com/get2knowio',
    ]);
  });

  it('says which links leave the site', () => {
    render(<SiteHeader links={links} />);
    expect(within(menu()).getByRole('link', { name: 'GitHub (leaves this site)' })).toBeInTheDocument();
    expect(within(menu()).getByRole('link', { name: 'Blog' })).toBeInTheDocument();
  });

  it.each([
    ['/', null, null],
    ['/projects', 'page', null],
    ['/projects/lantern', 'true', null],
    ['/blog/', null, 'page'],
    ['/blog/a-post', null, 'true'],
    ['/preview/blog/a-draft', null, 'true'],
    ['/projects-archive', null, null],
  ])('on %s marks the section it is in', (path, projects, blog) => {
    pathname = path;
    render(<SiteHeader links={links} />);
    expect(within(menu()).getByRole('link', { name: 'Projects' }).getAttribute('aria-current')).toBe(projects);
    expect(within(menu()).getByRole('link', { name: 'Blog' }).getAttribute('aria-current')).toBe(blog);
  });

  it('opens the phone panel, and closes it on Escape, a second press or a link', async () => {
    const user = userEvent.setup();
    render(<SiteHeader links={links} />);
    const button = () => screen.getByRole('button', { name: /(Open|Close) menu/ });
    const panel = menu().querySelector('ul');
    const isOpen = () => button().getAttribute('aria-expanded') === 'true' && panel?.dataset.open === 'true';

    expect(button()).toHaveAttribute('aria-controls', panel?.id);
    await user.click(button());
    expect(isOpen()).toBe(true);
    await user.keyboard('{Escape}');
    expect(isOpen()).toBe(false);
    expect(button()).toHaveFocus();

    await user.click(button());
    await user.click(button());
    expect(isOpen()).toBe(false);

    await user.click(button());
    const blog = within(menu()).getByRole('link', { name: 'Blog' });
    blog.addEventListener('click', (event) => {
      event.preventDefault();
    });
    await user.click(blog);
    expect(isOpen()).toBe(false);
  });
});

describe('footer', () => {
  it('has the line, the two lists and the logo, and nothing that leads nowhere', () => {
    render(<SiteFooter footer={getSiteShellLayout().footer} />);
    expect(screen.getByText('Building for a world where humans and AI work together.')).toBeInTheDocument();
    const hrefs = (name: string) =>
      within(screen.getByRole('navigation', { name }))
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'));
    expect(hrefs('Studio')).toEqual(['/projects', '/blog']);
    expect(hrefs('Connect')).toEqual([
      'https://github.com/get2knowio',
      'https://www.linkedin.com/in/paulofallon/',
    ]);
    expect(screen.getByRole('link', { name: 'get2know.io, home' })).toBeInTheDocument();
  });
});
