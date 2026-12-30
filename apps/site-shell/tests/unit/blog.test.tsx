import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PostView } from '@/components/blog-post/PostView';
import { BlogView } from '@/components/blog/BlogView';
import { blogEntry } from '@/lib/blog/entry';
import { arrange } from '@/lib/blog/list';
import { keepReading, postPage } from '@/lib/blog/post';
import { readingMinutes } from '@/lib/blog/reading-time';
import { headingsIn } from '@/lib/rich-text/headings';
import type { Post, Project } from '@/payload-types';

jest.mock('next/navigation', () => ({ useParams: () => ({}) }));

const text = (words: string) => ({ type: 'text', text: words });
const heading = (words: string, tag = 'h2') => ({ type: 'heading', tag, children: [text(words)] });
const paragraph = (words: string) => ({ type: 'paragraph', children: [text(words)] });
const body = (...children: unknown[]): Post['body'] => ({ root: { type: 'root', children } }) as never;

const project = (name: string, color?: string): Project =>
  ({ id: name.length, name, slug: name.toLowerCase(), color, _status: 'published' }) as Project;
const lantern = project('Lantern', 'coral');

let nextId = 1;
const post = (title: string, date: string, more: Partial<Post> = {}): Post =>
  ({
    id: nextId++,
    title,
    slug: title.toLowerCase().replaceAll(' ', '-'),
    description: `About ${title}.`,
    date: `${date}T12:00:00.000Z`,
    body: body(paragraph('Some words.')),
    _status: 'published',
    ...more,
  }) as Post;

const POSTS = [
  post('Fifth', '2026-12-01', { topics: ['trust-by-design', 'building-platforms'] }),
  post('Fourth', '2026-05-01', { topics: ['agentic-engineering'], projects: [lantern] }),
  post('Third', '2025-06-01', { topics: ['building-platforms'] }),
  post('Second', '2025-02-01'),
  post('First', '2023-02-01', { projects: [lantern] }),
];
const entries = POSTS.map(blogEntry);

describe('the blog’s list (spec 019)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/blog');
  });

  it('has the newest first, and a year only where it changes', () => {
    const { latest, rest } = arrange(entries, null);
    expect(latest?.title).toBe('Fifth');
    expect(rest.map(({ year, posts }) => [year, posts.map(({ title }) => title)])).toEqual([
      [null, ['Fourth']],
      ['2025', ['Third', 'Second']],
      ['2023', ['First']],
    ]);
    expect(arrange([], null)).toEqual({ latest: null, rest: [] });
  });

  it('shows one topic when its button is picked, puts it in the address, and brings the rest back', async () => {
    const user = userEvent.setup();
    render(<BlogView posts={entries} />);
    const titles = () => screen.getAllByRole('heading').map((h) => h.textContent);
    expect(within(screen.getByRole('group')).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'All',
      'Agentic engineering',
      'Trust by design',
      'Building platforms',
    ]);

    await user.click(screen.getByRole('button', { name: 'Building platforms' }));
    expect(titles().slice(1)).toEqual(['Fifth', '2025', 'Third', 'Follow along.']);
    expect(window.location.hash).toBe('#building-platforms');
    expect(screen.getByText('Showing 2 posts about Building platforms.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(titles()).toHaveLength(9);
    expect(window.location.href).not.toContain('#');
  });

  it('opens with the topic in the address picked, and ignores one it doesn’t know', () => {
    window.history.replaceState(null, '', '/blog#agentic-engineering');
    const { unmount } = render(<BlogView posts={entries} />);
    expect(screen.getByRole('button', { name: 'Agentic engineering' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('link', { name: 'Fifth' })).toBeNull();
    unmount();
    window.history.replaceState(null, '', '/blog#elsewhere');
    render(<BlogView posts={entries} />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('has no buttons when there is nothing to choose between', () => {
    const { rerender } = render(<BlogView posts={entries.slice(1, 2)} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<BlogView posts={[]} />);
    expect(screen.getByText('Nothing here yet. It’s on the list.')).toBeInTheDocument();
  });
});

describe('headings in the text', () => {
  const ids = (...nodes: unknown[]) => [...headingsIn(body(...nodes)).values()].map(({ id }) => id);

  it('have an address made from their words, each its own', () => {
    expect(ids(heading('It isn’t a café: 5 ways'), heading('Setup'), heading('Setup', 'h3'), heading('Setup'))).toEqual([
      'it-isnt-a-cafe-5-ways',
      'setup',
      'setup-2',
      'setup-3',
    ]);
  });

  it('get one without letters, and never one the page uses itself', () => {
    expect(ids(heading('→'), heading('日本語'), heading('How it works'), heading('   '))).toEqual([
      'section',
      '日本語',
      'how-it-works-2',
    ]);
  });
});

describe('a post’s page', () => {
  const author = { name: 'Ada Wren', role: 'Keeper of lamps', portrait: null };
  const page = (own: Post) => postPage(own, { posts: POSTS, author });

  it('counts its words and its code, and never less than a minute', () => {
    const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');
    expect(readingMinutes(body(paragraph('Short.')))).toBe(1);
    expect(readingMinutes(body(paragraph(words(500)), { type: 'block', fields: { blockType: 'code', code: words(500) } }))).toBe(5);
  });

  it('lists its main sections when there are three, each leading to its heading', () => {
    const sections = [heading('One'), heading('Under one', 'h3'), heading('Two'), heading('Three')];
    render(<PostView post={page(post('Long', '2026-01-01', { body: body(...sections) }))} />);
    const [list] = screen.getAllByRole('navigation', { name: 'On this page' });
    const links = within(list as HTMLElement).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['One', 'Two', 'Three']);
    for (const link of links) {
      expect(document.getElementById((link.getAttribute('href') ?? '').slice(1))?.textContent).toBe(link.textContent);
    }
    expect(page(post('Short', '2026-01-01', { body: body(...sections.slice(0, 3)) })).sections).toEqual([]);
  });

  it('offers two others: the same project, then the same topic, then the newest', () => {
    const about = (more: Partial<Post>) => keepReading(blogEntry(post('New', '2027-01-01', more)), entries).map(({ title }) => title);
    expect(about({ projects: [lantern], topics: ['building-platforms'] })).toEqual(['Fourth', 'First']);
    expect(about({ topics: ['agentic-engineering'] })).toEqual(['Fourth', 'Fifth']);
    expect(about({})).toEqual(['Fifth', 'Fourth']);
    expect(keepReading(entries[0]!, entries.slice(0, 1))).toEqual([]);
  });

  it('names its author, topics and projects, and leaves out what it hasn’t got', () => {
    const { unmount } = render(<PostView post={page(POSTS[1]!)} />);
    expect(screen.getByText('Keeper of lamps')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Topics' })).getByRole('link')).toHaveAttribute('href', '/blog#agentic-engineering');
    expect(within(screen.getByRole('list', { name: 'Projects in this post' })).getByRole('link', { name: 'Lantern' })).toHaveAttribute(
      'href',
      '/projects/lantern',
    );
    unmount();

    const { container } = render(<PostView post={postPage(POSTS[3]!, { posts: [], author: null })} />);
    expect(screen.queryByRole('list', { name: 'Topics' })).toBeNull();
    expect(container.querySelector('footer')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Keep reading' })).toBeNull();
    expect(screen.getByText(/1 min read/)).toHaveTextContent('February 1, 2025 · 1 min read');
  });
});
