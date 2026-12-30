/** @jest-environment node */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';

import { checkSite, namePattern, type SiteContent, type UnannouncedProject } from '@/lib/site-update/check';

/** The check before every update (spec 014, SC-002): a planted detail has to be found every time. */

let root: string;
let outDir: string;

const write = (name: string, contents: string | Buffer): void => {
  const file = path.join(outDir, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
};

const lantern: UnannouncedProject = {
  id: '9',
  name: 'Lantern',
  slug: 'lantern',
  repositories: ['example-org/lantern'],
  nameAllowed: false,
  files: [],
};

const content = (project: Partial<UnannouncedProject> = {}): SiteContent => ({
  unannounced: [{ ...lantern, ...project }],
  published: [
    { collection: 'posts', id: '1', title: 'Hello', slug: 'hello' },
    { collection: 'projects', id: '2', title: 'Tidepool', slug: 'tidepool' },
  ],
  unpublished: [{ collection: 'projects', id: '9', title: 'Lantern', slug: 'lantern' }],
});

const kinds = (project: Partial<UnannouncedProject> = {}): string[] =>
  checkSite(outDir, content(project)).map((finding) => finding.kind);

beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'site-check-'));
  outDir = path.join(root, 'out');
  write('index.html', '<h1>Welcome</h1>');
  write('blog/hello.html', '<p>Hello</p>');
  write('projects/tidepool.html', '<p>Tidepool</p>');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('checkSite', () => {
  it('passes a site that says nothing about the draft', () => {
    expect(checkSite(outDir, content())).toEqual([]);
  });

  it('says which project, what was found, and which entry to fix', () => {
    write('blog/hello.html', '<p>Built with Lantern.</p>');
    write('blog/hello.txt', 'Built with Lantern.');
    write('index.html', '<p>Built with Lantern.</p>');

    expect(checkSite(outDir, content())).toEqual([
      {
        kind: 'name',
        title: 'Lantern',
        entry: { collection: 'projects', id: '9' },
        places: [
          { label: 'the post "Hello"', entry: { collection: 'posts', id: '1' } },
          { label: 'the homepage' },
        ],
      },
    ]);
  });

  it.each([
    ['a possessive', "Lantern's first release"],
    ['a hyphen', 'a Lantern-based setup'],
    ['a script', '{"text":"Built with\\nLantern"}'],
    ['markup inside the name', 'Built with Lan<b>tern</b>'],
    ['a comment React leaves behind', 'Built with <!-- -->Lantern<!-- -->.'],
  ])('finds the name next to %s', (_, text) => {
    write('blog/hello.html', text);
    expect(kinds()).toEqual(['name']);
  });

  it.each([
    ['another word', 'Lanterns and Lanterna'],
    ['other capitals', 'a lantern in the LANTERN room'],
  ])('ignores %s', (_, text) => {
    write('blog/hello.html', text);
    expect(kinds()).toEqual([]);
  });

  it.each([
    ['HTML', 'Salt &amp; Lantern&#x27;s Light'],
    ['a script', 'Salt \\u0026 Lantern\\\'s Light'],
    ['data inside a script', 'Salt \\\\u0026 Lantern\'s Light'],
    ['an address', 'Salt%20%26%20Lantern%27s%20Light'],
    ['a line break', "Salt &amp;\n   Lantern's Light"],
    ['markup', "Salt &amp; <em>Lantern's</em> Light"],
  ])('finds a name with special characters written for %s', (_, text) => {
    write('blog/hello.html', `<p>${text}</p>`);
    expect(kinds({ name: "Salt & Lantern's Light" })).toEqual(['name']);
  });

  it('finds the name in a file name', () => {
    write('images/Lantern-diagram.svg', '<svg/>');
    expect(kinds()).toEqual(['name']);
  });

  it('lets an allowed name through, and still checks the rest', () => {
    write('blog/hello.html', '<p>Lantern: github.com/Example-Org/Lantern and /projects/LANTERN</p>');
    expect(kinds({ nameAllowed: true }).sort()).toEqual(['address', 'repository']);
  });

  it.each([
    ['address', '<a href="/projects/lantern">x</a>'],
    ['address', '<a href="/projects/lantern#setup">x</a>'],
    ['repository', 'git clone https://github.com/example-org/lantern.git'],
    ['repository', 'See example-org/lantern.'],
  ])('finds the %s in %s', (kind, text) => {
    write('blog/hello.html', text);
    expect(kinds()).toEqual([kind]);
  });

  it('is not fooled by a longer address or repository', () => {
    write(
      'blog/hello.html',
      '/projects/lantern-two github.com/example-org/lantern-two github.com/example-org/lantern.js',
    );
    expect(kinds()).toEqual([]);
  });

  it('finds an image by its address, and a copy under another name', () => {
    const source = path.join(root, 'lantern-logo.png');
    writeFileSync(source, Buffer.from('the bytes of a logo'));
    const files = [{ filename: 'lantern-logo.png', source: 'artwork' as const, path: source }];

    write('images/shared.png', Buffer.from('the bytes of a l0go'));
    expect(kinds({ files })).toEqual([]);

    write('images/shared.png', Buffer.from('the bytes of a logo'));
    expect(kinds({ files })).toEqual(['image']);

    rmSync(path.join(outDir, 'images'), { recursive: true });
    write('blog/hello.html', '<img src="/api/artwork/file/lantern-logo.png">');
    expect(kinds({ files })).toEqual(['image']);
  });

  it.each(['artwork/lantern logo.png', 'artwork/720/lantern logo.png.webp'])(
    'finds the site’s own copy of a logo or screenshot at %s',
    (name) => {
      const files = [{ filename: 'lantern logo.png', source: 'artwork' as const }];
      write(name, Buffer.from('made smaller, so not the same bytes'));
      expect(kinds({ files })).toEqual(['image']);
      expect(kinds({ files: [{ filename: 'logo.png', source: 'artwork' }] })).toEqual([]);
    },
  );

  it('finds a resized image that was left in the export', () => {
    write('media/lamp-320x180.jpg', Buffer.from('x'));
    expect(kinds({ files: [{ filename: 'lamp-320x180.jpg', source: 'media' }] })).toEqual(['image']);
  });

  it('finds a sharing picture made from an image', () => {
    write('media/share/a lamp.png.jpg', Buffer.from('x'));
    expect(kinds({ files: [{ filename: 'a lamp.png', source: 'media' }] })).toEqual(['image']);
    expect(kinds({ files: [{ filename: 'lamp.png', source: 'media' }] })).toEqual([]);
  });

  it('refuses a page, a sitemap line and a feed entry for anything unpublished', () => {
    write('blog/secret.html', '<p>A post that was taken down</p>');
    write('sitemap.xml', '<url><loc>https://example.org/blog/secret</loc></url>');
    write('rss.xml', '<item><link>https://example.org/blog/secret</link></item>');

    expect(checkSite(outDir, content())).toEqual([
      {
        kind: 'unpublished-page',
        title: '/blog/secret',
        places: [{ label: 'a page of its own' }, { label: 'the RSS feed' }, { label: 'the sitemap' }],
      },
    ]);
  });

  it("accepts the site's own index pages and their data", () => {
    write('blog.html', '');
    write('blog/__next._tree.txt', '');
    write('sitemap.xml', '<loc>https://example.org/blog</loc><loc>https://example.org/blog/hello</loc>');
    expect(kinds()).toEqual([]);
  });

  it('can\'t pass a site that isn\'t there', () => {
    expect(() => checkSite(path.join(root, 'nowhere'), content())).toThrow('no finished site');
    mkdirSync(path.join(root, 'empty'));
    expect(() => checkSite(path.join(root, 'empty'), content())).toThrow('is empty');
  });
});

describe('namePattern', () => {
  it('handles names that are awkward in a pattern or outside English', () => {
    expect(namePattern('C++ Kit').test('the C++ Kit is here')).toBe(true);
    expect(namePattern('Étoile').test('une Étoile brille')).toBe(true);
    expect(namePattern('Étoile').test('uneÉtoile')).toBe(false);
  });
});
