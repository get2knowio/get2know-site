import { render, screen } from '@testing-library/react';

import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { FlowDiagram } from '@/components/ui/FlowDiagram';
import { LifecycleBadge, type Lifecycle } from '@/components/ui/LifecycleBadge';
import { RichText, type RichTextProps } from '@/components/ui/RichText';
import { leavesSite } from '@/lib/links';

describe('leavesSite', () => {
  it.each([
    ['https://example.org/lantern', true],
    ['//example.org', true],
    ['https://get2know.io.example.org', true],
    ['https://www.get2know.io/blog', false],
    ['https://get2know.io', false],
    ['/projects', false],
    ['#top', false],
    ['mailto:someone@example.org', false],
    ['https://', false],
  ])('%s: %s', (href, expected) => {
    expect(leavesSite(href)).toBe(expected);
  });
});

describe('ButtonLink', () => {
  it('opens another site in a new tab and says so', () => {
    render(<ButtonLink href="https://example.org/lantern">Source</ButtonLink>);
    const link = screen.getByRole('link', { name: 'Source (opens in a new tab)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('stays in this tab on this site', () => {
    render(<ButtonLink href="/projects">All projects</ButtonLink>);
    expect(screen.getByRole('link', { name: 'All projects' })).not.toHaveAttribute('target');
  });
});

describe('LifecycleBadge', () => {
  const all: [Lifecycle, string][] = [
    ['active', 'Active'],
    ['preview', 'Preview'],
    ['research', 'Research'],
    ['deprecated', 'Deprecated'],
    ['archived', 'Archived'],
  ];

  it.each(all)('%s has its word', (lifecycle, word) => {
    render(<LifecycleBadge lifecycle={lifecycle} />);
    expect(screen.getByText(word)).toHaveClass(`g2k-badge-${lifecycle}`);
  });

  it('gives each status its own shape', () => {
    const shapes = all.map(([lifecycle]) => {
      const { container } = render(<LifecycleBadge lifecycle={lifecycle} />);
      return container.querySelector('svg')?.innerHTML;
    });
    expect(new Set(shapes).size).toBe(all.length);
  });

  it.each([null, undefined])('shows nothing for a project with no status (%s)', (lifecycle) => {
    const { container } = render(<LifecycleBadge lifecycle={lifecycle} />);
    expect(container).toBeEmptyDOMElement();
  });
});

it('Breadcrumb marks the page the visitor is on', () => {
  render(<Breadcrumb items={[{ label: 'Projects', href: '/projects' }, { label: 'Lantern' }]} />);
  expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/projects');
  expect(screen.getByText('Lantern')).toHaveAttribute('aria-current', 'page');
});

it('CodeBlock keeps the code exactly as typed and can be reached by keyboard', () => {
  const code = 'lantern up\n  --quiet\n';
  render(<CodeBlock code={code} language="bash" />);
  const block = screen.getByRole('region', { name: 'Code' });
  expect(block.textContent).toBe(code);
  expect(block).toHaveAttribute('tabindex', '0');
});

describe('FlowDiagram', () => {
  const steps = [{ label: 'light' }, { label: ' ' }, { label: 'carry' }];

  it('is an ordered list of the steps that have words', () => {
    render(<FlowDiagram steps={steps} caption="How Lantern works" />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['1light', '2carry']);
    expect(screen.getByText('How Lantern works')).toBeInTheDocument();
  });

  it.each([
    ['g2k-teal', false],
    ['g2k-brass', true],
    ['g2k-copper', true],
    ['g2k-coral', true],
    [null, false],
    ['something-else', false],
  ])('draws the stored accent %s in one of the two marks', (accent, isCopper) => {
    render(<FlowDiagram steps={steps} accent={accent} />);
    expect(screen.getByRole('list').classList.contains('g2k-flow-copper')).toBe(isCopper);
  });
});

describe('RichText', () => {
  const text = (value: string, format = 0) => ({ type: 'text', text: value, format });
  const link = (url: string, newTab = false) => ({ type: 'link', fields: { url, newTab }, children: [text(url)] });
  const doc = (...children: unknown[]) => ({ root: { children } }) as unknown as NonNullable<RichTextProps['data']>;

  it('keeps one h1 on the page', () => {
    render(<RichText data={doc({ type: 'heading', tag: 'h1', children: [text('Lantern')] })} />);
    expect(screen.getByRole('heading', { level: 2, name: 'Lantern' })).toBeInTheDocument();
  });

  it('marks only the links that leave the site', () => {
    render(<RichText data={doc({ type: 'paragraph', children: [link('/blog'), link('https://example.org', true)] })} />);
    expect(screen.getByRole('link', { name: '/blog' })).not.toHaveAttribute('target');
    expect(screen.getByRole('link', { name: 'https://example.org (opens in a new tab)' })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it('makes lists out of lists', () => {
    const items = ['oil', 'wick'].map((word) => ({ type: 'listitem', children: [text(word)] }));
    render(<RichText data={doc({ type: 'list', tag: 'ul', children: items })} />);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['oil', 'wick']);
  });

  it('draws only the drawings the page passes in', () => {
    const block = { type: 'block', fields: { blockType: 'projectDiagram', component: 'LanternDrawing' } };
    const { container, rerender } = render(<RichText data={doc(block)} />);
    expect(container).toHaveTextContent('');
    rerender(<RichText data={doc(block)} drawings={{ LanternDrawing: () => <p>a lantern</p> }} />);
    expect(container).toHaveTextContent('a lantern');
  });

  it('shows nothing for an empty field', () => {
    const { container } = render(<RichText data={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
