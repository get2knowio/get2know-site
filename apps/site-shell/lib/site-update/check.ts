/**
 * The check before every site update (spec 014, FR-007 to FR-011).
 *
 * It reads the finished files, not the code that made them, so it also catches
 * a leak nobody thought of: a name in a post, an image that should have been
 * left out, a page a later design forgot to filter. A finding stops the update
 * before anything leaves the CMS.
 */
import { createHash } from 'crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import path from 'path';

import type { Finding, FindingKind, FindingPlace } from './types';

export interface UnannouncedProject {
  id: string;
  name: string;
  slug: string;
  /** `owner/name`. */
  repositories: string[];
  /** The owner said this name may appear early. Everything else is still checked. */
  nameAllowed: boolean;
  /** Images and artwork that no published page uses. */
  files: ProjectFile[];
}

export interface ProjectFile {
  filename: string;
  source: 'media' | 'artwork';
  /** Where the CMS keeps it, to recognize a copy under another name. */
  path?: string;
}

/** A published page's address, and the entry it comes from. */
export interface PublishedPage {
  collection: 'posts' | 'projects';
  id: string;
  title: string;
  slug: string;
}

export interface SiteContent {
  unannounced: UnannouncedProject[];
  published: PublishedPage[];
  /** Posts and projects that aren't published, to name one that got a page. */
  unpublished: PublishedPage[];
}

const SECTIONS = { blog: 'posts', projects: 'projects' } as const;
type Section = keyof typeof SECTIONS;

/** Files whose bytes can't hold readable text. Everything else is searched. */
const BINARY = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.ico', '.woff', '.woff2', '.ttf', '.otf',
  '.eot', '.pdf', '.mp4', '.webm', '.mp3', '.zip', '.gz', '.br', '.wasm',
]);

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
};

/**
 * Undo the ways a page can spell a character: HTML entities, `\u0026` in JSON
 * and scripts, and `%20` in addresses. Runs twice because the data Next puts
 * inside a page is encoded twice.
 */
function decode(text: string): string {
  const fromCode = (code: number, original: string): string =>
    code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : original;
  let out = text;
  for (let pass = 0; pass < 2; pass += 1) {
    out = out
      .replace(/&#x([0-9a-f]{1,6});/gi, (all, hex: string) => fromCode(parseInt(hex, 16), all))
      .replace(/&#(\d{1,7});/g, (all, dec: string) => fromCode(Number(dec), all))
      .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (all, name: string) => NAMED_ENTITIES[name] ?? all)
      .replace(/\\+u([0-9a-f]{4})/gi, (all, hex: string) => fromCode(parseInt(hex, 16), all))
      .replace(/\\+(["'/])/g, '$1')
      .replace(/\\+[nrt]/g, ' ')
      .replace(/(?:%[0-9a-f]{2})+/gi, (all) => {
        try {
          return decodeURIComponent(all);
        } catch {
          return all;
        }
      });
  }
  return out.normalize('NFC');
}

/** The same text with markup removed, so `Blue <em>Lantern</em>` reads "Blue Lantern". */
const withoutTags = (text: string): string => text.replace(/<!--[\s\S]*?-->|<[^<>]*>/g, '');

/** The whole name, with the same capitals. Any run of spaces counts as one. */
export function namePattern(name: string): RegExp {
  const words = name.normalize('NFC').trim().split(/\s+/).map(escapeRegExp).join('\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${words}(?![\\p{L}\\p{N}])`, 'u');
}

/** `/projects/lantern`, but not `/projects/lantern-two`. */
const addressPattern = (slug: string): RegExp =>
  new RegExp(`(?<![\\w-])projects/${escapeRegExp(slug)}(?![\\w-])`, 'i');

/** `example-org/lantern` or `lantern.git`, but not `lantern-two` or `lantern.js`. */
const repositoryPattern = (repository: string): RegExp =>
  new RegExp(`(?<![\\w-])${escapeRegExp(repository)}(?![\\w-]|\\.(?!git\\b)[\\w-])`, 'i');

const filePattern = (file: ProjectFile): RegExp => {
  const name = escapeRegExp(file.filename.normalize('NFC'));
  // An artwork file can share its name with an ordinary image, so it only
  // counts at an artwork address. A copy is caught by its contents below.
  // The site's own copies are at `/artwork/lantern.svg`, `/artwork/720/lantern.png.webp`
  // and `/artwork/share/lantern.png.jpg`.
  return file.source === 'artwork'
    ? new RegExp(`(?:private-artwork|artwork(?:/file|/\\d+|/share)?)/${name}(?:\\.webp|\\.jpg)?(?![\\w.-])`, 'i')
    : new RegExp(`media/(?:file/|share/)?${name}(?:\\.jpg)?(?![\\w.-])`, 'i');
};

interface OutFile {
  /** Relative to the export, with forward slashes. */
  name: string;
  absolute: string;
}

function listFiles(outDir: string): OutFile[] {
  return readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const absolute = path.join(entry.parentPath, entry.name);
      return { absolute, name: path.relative(outDir, absolute).split(path.sep).join('/') };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const hashOf = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex');

/** `blog/hello.html`, `blog/hello.txt` and `blog/hello/x.txt` are all the page "hello". */
function pageOf(name: string): { section: Section; slug: string } | null {
  const match = /^(blog|projects)\/(.+)$/.exec(name);
  if (!match?.[1] || !match[2]) return null;
  const first = match[2].split('/')[0] ?? '';
  const slug = match[2].includes('/') ? first : first.replace(/\.(html|txt|json|xml)$/, '');
  return { section: match[1] as Section, slug };
}

/** Next writes `blog/__next.…` data files for the section's own index page. */
const isIndexData = (slug: string): boolean => slug === 'index' || slug.startsWith('__next');

const FIXED_PLACES: [RegExp, string][] = [
  [/^(index\.|__next)/, 'the homepage'],
  [/^(blog\.|blog\/(index|__next))/, 'the blog page'],
  [/^(projects\.|projects\/(index|__next))/, 'the Projects page'],
  [/^rss\.xml/, 'the RSS feed'],
  [/^sitemap\.xml/, 'the sitemap'],
  [/^(404|_not-found)/, 'the "not found" page'],
  [/^_next\//, "the site's own code"],
];

function placeOf(name: string, content: SiteContent): FindingPlace {
  const page = pageOf(name);
  if (page && !isIndexData(page.slug)) {
    const collection = SECTIONS[page.section];
    const entry = [...content.published, ...content.unpublished].find(
      (candidate) => candidate.collection === collection && candidate.slug === page.slug,
    );
    const noun = collection === 'posts' ? 'post' : 'project page';
    return entry
      ? { label: `the ${noun} "${entry.title}"`, entry: { collection, id: entry.id } }
      : { label: `the ${noun} at /${page.section}/${page.slug}` };
  }
  const fixed = FIXED_PLACES.find(([pattern]) => pattern.test(name));
  return { label: fixed ? fixed[1] : `the file ${name}` };
}

/** Pages with an entry to open come first: that is where the fix is. */
const sortPlaces = (places: FindingPlace[]): FindingPlace[] =>
  [...places].sort((a, b) => Number(Boolean(b.entry)) - Number(Boolean(a.entry)));

/**
 * Search the finished site for anything that isn't public yet. Returns one
 * finding for each detail, empty when the site is safe to send. Throws if it
 * can't read the files, which stops the update too (FR-011).
 */
export function checkSite(outDir: string, content: SiteContent): Finding[] {
  if (!existsSync(outDir)) throw new Error(`There is no finished site to check at ${outDir}.`);
  const files = listFiles(outDir);
  if (files.length === 0) throw new Error(`The finished site at ${outDir} is empty.`);

  const found = new Map<string, Finding>();
  const record = (
    kind: FindingKind,
    subject: { title: string; entry?: { collection: string; id: string } },
    place: FindingPlace,
  ): void => {
    const key = `${kind}:${subject.entry ? `${subject.entry.collection}:${subject.entry.id}` : subject.title}`;
    const finding = found.get(key) ?? { kind, ...subject, places: [] };
    if (!finding.places.some((known) => known.label === place.label)) finding.places.push(place);
    found.set(key, finding);
  };

  const needles = content.unannounced.map((project) => ({
    subject: {
      title: project.name || project.slug,
      entry: { collection: 'projects', id: project.id },
    },
    patterns: [
      ...(project.name.trim() && !project.nameAllowed
        ? [{ kind: 'name' as const, pattern: namePattern(project.name) }]
        : []),
      ...(project.slug ? [{ kind: 'address' as const, pattern: addressPattern(project.slug) }] : []),
      ...project.repositories.map((repository) => ({
        kind: 'repository' as const,
        pattern: repositoryPattern(repository),
      })),
      ...project.files.map((file) => ({ kind: 'image' as const, pattern: filePattern(file) })),
    ],
  }));

  // Contents of the images that must not go out, by size so that only a file of
  // exactly that size is ever hashed.
  const privateBySize = new Map<number, { hash: string; subject: (typeof needles)[number]['subject'] }[]>();
  content.unannounced.forEach((project, index) => {
    const subject = needles[index]?.subject;
    if (!subject) return;
    for (const file of project.files) {
      if (!file.path || !existsSync(file.path)) continue;
      const { size } = statSync(file.path);
      privateBySize.set(size, [...(privateBySize.get(size) ?? []), { hash: hashOf(file.path), subject }]);
    }
  });

  for (const file of files) {
    const place = placeOf(file.name, content);
    // File names count too, at the address they will have (FR-007).
    const views = [decode(`/${file.name}`)];
    if (!BINARY.has(path.extname(file.name).toLowerCase())) {
      const raw = readFileSync(file.absolute, 'utf8').normalize('NFC');
      const text = decode(raw);
      views.push(raw, text, withoutTags(text));
    }
    for (const { subject, patterns } of needles) {
      for (const { kind, pattern } of patterns) {
        if (views.some((view) => pattern.test(view))) record(kind, subject, place);
      }
    }
    const sameSize = privateBySize.get(statSync(file.absolute).size);
    if (sameSize) {
      const hash = hashOf(file.absolute);
      for (const match of sameSize) if (match.hash === hash) record('image', match.subject, place);
    }
  }

  // Every post and project page has to belong to something published (FR-009).
  const publicSlugs = new Set(content.published.map((page) => `${page.collection}/${page.slug}`));
  const refuse = (section: Section, slug: string, place: FindingPlace): void => {
    const collection = SECTIONS[section];
    if (publicSlugs.has(`${collection}/${slug}`)) return;
    const entry = content.unpublished.find((page) => page.collection === collection && page.slug === slug);
    record(
      'unpublished-page',
      entry
        ? { title: entry.title, entry: { collection, id: entry.id } }
        : { title: `/${section}/${slug}` },
      place,
    );
  };
  for (const { name, absolute } of files) {
    const page = pageOf(name);
    if (page && !isIndexData(page.slug)) refuse(page.section, page.slug, { label: 'a page of its own' });
    if (name === 'sitemap.xml' || name === 'rss.xml') {
      const text = decode(readFileSync(absolute, 'utf8'));
      for (const match of text.matchAll(/<(?:loc|link)>[^<]*?\/(blog|projects)\/([^</?#]+)[^<]*</g)) {
        if (match[1] && match[2]) refuse(match[1] as Section, match[2], placeOf(name, content));
      }
    }
  }

  return [...found.values()].map((finding) => ({ ...finding, places: sortPlaces(finding.places) }));
}
