import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { ProjectBand } from '@/components/home/ProjectBand';
import { LatestPosts } from '@/components/home/LatestPosts';
import { projectTab, whatsNextTab, type BandTab } from '@/lib/home/band';
import type { Project } from '@/payload-types';

let wantsLess = false;

beforeEach(() => {
  wantsLess = false;
  jest.useFakeTimers();
  window.matchMedia = ((query: string) => ({
    matches: wantsLess,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => jest.useRealTimers());

const project = (name: string, phrase: string, color: Project['color']): BandTab =>
  projectTab({ slug: name.toLowerCase(), name, phrase, color, summary: `About ${name}.` } as Project);
const TABS = [project('Lantern', 'workshop', 'coral'), project('Tidepool', 'web', 'navy'), whatsNextTab()];

const heading = () => screen.getByRole('heading', { level: 2 }).textContent;
const selected = () => screen.getByRole('tab', { selected: true });
/** In small steps, because every letter sets the timer for the next one. */
const pass = (ms: number) => {
  for (let i = 0; i < ms / 20; i += 1) act(() => jest.advanceTimersByTime(20));
};

describe('ProjectBand', () => {
  it('shows each project in its own color, and says the heading when one is picked', () => {
    const { container } = render(<ProjectBand tabs={TABS} />);
    const band = container.querySelector<HTMLElement>('.site-band');
    expect(band?.style.getPropertyValue('--pick')).toBe('#FFA28F');

    fireEvent.click(screen.getByRole('tab', { name: 'Tidepool' }));
    expect(band?.style.getPropertyValue('--pick')).toBe('#1F3957');
    expect(container.querySelector('style')?.textContent).toBe(':root{--pick:#1F3957;--pick-ink:#F7F6F1}');
    expect(heading()).toContain('get to know your web.');
    expect(container.querySelector('[aria-live]')).toHaveTextContent('get to know your web.');
  });

  it('moves by keyboard, around the ends', () => {
    render(<ProjectBand tabs={TABS} />);
    const press = (key: string) => fireEvent.keyDown(selected(), { key });
    press('ArrowLeft');
    expect(selected()).toHaveTextContent("What's next");
    expect(selected()).toHaveFocus();
    press('ArrowRight');
    expect(selected()).toHaveTextContent('Lantern');
    press('End');
    press('Home');
    expect(selected()).toHaveTextContent('Lantern');
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  });

  it('moves by itself without saying so, and stops for good once a tab is picked', () => {
    const { container } = render(<ProjectBand tabs={TABS} />);
    pass(9000);
    expect(selected()).toHaveTextContent('Tidepool');
    expect(container.querySelector('[aria-live]')).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole('tab', { name: 'Lantern' }));
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    pass(20_000);
    expect(selected()).toHaveTextContent('Lantern');
  });

  it('can be stopped and started with its button', () => {
    render(<ProjectBand tabs={TABS} />);
    fireEvent.click(screen.getByRole('button', { name: /^Stop/ }));
    pass(20_000);
    expect(selected()).toHaveTextContent('Lantern');
    fireEvent.click(screen.getByRole('button', { name: /^Start/ }));
    pass(9000);
    expect(selected()).toHaveTextContent('Tidepool');
  });

  it('holds while the keyboard is in it', () => {
    render(<ProjectBand tabs={TABS} />);
    act(() => {
      selected().focus();
    });
    pass(20_000);
    expect(selected()).toHaveTextContent('Lantern');
  });

  it('never moves for someone who asked for less motion', () => {
    wantsLess = true;
    render(<ProjectBand tabs={TABS} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    pass(30_000);
    expect(selected()).toHaveTextContent('Lantern');
  });

  it('shows What’s next by itself when there are no projects', () => {
    render(<ProjectBand tabs={[whatsNextTab()]} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Follow by RSS' })).toHaveAttribute('href', '/rss.xml');
  });

  it('opens a preview on the draft’s tab, marked, and stays there', () => {
    const draft = { ...project('Moonquay', 'harbor', 'mint'), isDraft: true };
    render(<ProjectBand tabs={[TABS[0]!, draft, whatsNextTab()]} startOn="moonquay" staysPut />);
    expect(selected()).toHaveTextContent('MoonquayDraft');
    pass(20_000);
    expect(selected()).toHaveTextContent('Moonquay');
  });

  it('is plain links before its script runs', () => {
    const page = document.createElement('div');
    page.innerHTML = renderToString(<ProjectBand tabs={TABS} />);
    const links = [...page.querySelectorAll('.site-band__tab')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/projects/lantern',
      '/projects/tidepool',
      '#whats-next',
    ]);
    expect(page.querySelector('[role=tab], button')).toBeNull();
    expect(page.querySelector('noscript')?.innerHTML).toContain('id="whats-next"');
  });
});

describe('LatestPosts', () => {
  const post = { slug: 'hello', title: 'Hello', summary: 'A first post.', date: 'May 2, 2026', rawDate: '2026-05-02' };

  it('names a post’s projects beside its date', () => {
    render(<LatestPosts posts={[{ ...post, projects: ['Lantern'] }]} />);
    const link = screen.getByRole('link', { name: /Hello/ });
    expect(link).toHaveAttribute('href', '/blog/hello');
    expect(within(link).getByText(/Lantern/)).toHaveTextContent('May 2, 2026 · Lantern');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('We’re up 2 know good, read all about it.');
  });

  it('is left out when there are none', () => {
    const { container } = render(<LatestPosts posts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
