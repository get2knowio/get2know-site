/** @jest-environment node */
import { withPublishedLinks } from '@/lib/cms/published-links';

/** Pages never receive a link to something unpublished (spec 014, FR-002). */

const published = new Set(['projects:1', 'posts:5']);
const draft = { id: 2, name: 'Lantern', _status: 'draft' };
const open = { id: 1, name: 'Tidepool', _status: 'published' };

const link = (value: unknown, relationTo = 'projects') => ({
  type: 'link',
  fields: { linkType: 'internal', doc: { relationTo, value } },
  children: [{ type: 'text', text: 'this one' }],
});

describe('withPublishedLinks', () => {
  it("drops a post's linked projects that are drafts, filled in or not", () => {
    expect(withPublishedLinks({ title: 'Hello', projects: [open, draft, 1, 2] }, published)).toEqual({
      title: 'Hello',
      projects: [open, 1],
    });
  });

  it('drops related projects at every level', () => {
    const project = {
      id: 1,
      related: [
        { id: 'a', project: draft, note: 'Works with it' },
        { id: 'b', project: { ...open, related: [{ id: 'c', project: 2 }] } },
      ],
    };
    const result = withPublishedLinks(project, published);
    expect(result.related).toEqual([{ id: 'b', project: { ...open, related: [] } }]);
    expect(JSON.stringify(result)).not.toContain('Lantern');
  });

  it('keeps the words of a text link to a draft, without the link', () => {
    const body = { root: { children: [{ type: 'paragraph', children: [link(draft), link(open), link(5, 'posts')] }] } };
    expect(withPublishedLinks(body, published).root.children[0]?.children).toEqual([
      { type: 'text', text: 'this one' },
      link(open),
      link(5, 'posts'),
    ]);
  });

  it('leaves everything else exactly as it was', () => {
    const post = {
      id: 5,
      hero: { image: { id: 3, filename: 'a.jpg' }, alt: null },
      tags: [{ id: 'x', tag: 'Rust' }],
      body: { root: { children: [{ type: 'link', fields: { url: 'https://example.org' }, children: [] }] } },
    };
    expect(withPublishedLinks(post, published)).toEqual(post);
  });
});
