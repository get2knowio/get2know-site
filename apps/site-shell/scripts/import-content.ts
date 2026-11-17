/**
 * import-content.ts (US2 / FR-006, SC-002) — one-time migration.
 *
 * Reads content/blog, content/projects, content/merch and writes them into
 * Payload via the Local API, preserving slugs exactly. Markdown prose is
 * converted to Lexical; the two in-body MDX components (<Image>, <PlaylistEmbed>)
 * are reconstructed as Lexical blocks (FR-015). Hero/gallery images are
 * uploaded into Media so responsive sizes + blur-up are generated (FR-017).
 *
 * Run on a Payload-supported Node (20/22) against a running Postgres:
 *   npm run -w apps/site-shell import-content
 *
 * Idempotent-ish: existing docs (matched by slug) are updated, not duplicated.
 */
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical';
import matter from 'gray-matter';
import { getPayload, type Payload } from 'payload';

import { toNoonUtc } from '../lib/cms/day-only-date';
import config from '../payload.config';

const filename = fileURLToPath(import.meta.url);
const appRoot = path.resolve(path.dirname(filename), '..');
const repoRoot = path.resolve(appRoot, '..', '..');
const contentRoot = path.join(repoRoot, 'content');
const publicRoot = path.join(appRoot, 'public');

// ── Frontmatter shapes ───────────────────────────────────────────────────────
// gray-matter types `data` as `any`; declaring the shapes we read keeps the
// import type-safe (and lint-clean under the type-checked ruleset).

interface HeroFrontmatter {
  src?: string;
  alt?: string;
  caption?: string;
  focalPoint?: unknown;
}

interface PostFrontmatter {
  title?: string;
  date?: string;
  description?: string;
  hero?: HeroFrontmatter;
}

interface ProjectLinkFrontmatter {
  label: string;
  url: string;
  type?: string;
}

interface ProjectFrontmatter {
  name?: string;
  status?: string;
  summary?: string;
  tags?: string[];
  links?: ProjectLinkFrontmatter[];
  hero?: HeroFrontmatter;
  order?: number;
  tier?: string;
}

interface MerchImageFrontmatter {
  url?: string;
  alt?: string;
}

interface MerchProduct {
  slug: string;
  name?: string;
  shortDescription?: string;
  longDescription?: string;
  priceDisplay?: string;
  heroImage?: MerchImageFrontmatter;
  galleryImages?: MerchImageFrontmatter[];
  status?: string;
  sortOrder?: number;
}

/** Parse a Markdown file, returning typed frontmatter + body. */
function parseFrontmatter<T>(file: string): { fm: T; content: string } {
  const { data, content } = matter(readFileSync(file, 'utf8'));
  return { fm: data as T, content };
}

/**
 * Resolve a referenced image to a real file path. Frontmatter refs are usually
 * bare filenames (`hero.jpg`, `deacon_banner.jpg`) whose files live in the
 * parallel `content/images/**` tree (mirrored to `public/content-images/**`),
 * not next to the Markdown — so we search those mirrors too, keyed off the
 * content item's slug and section (blog posts drop the `blog/` segment;
 * projects keep `projects/`). Absolute refs (`/images/merch/x.jpg`) resolve
 * against `public/`.
 */
function resolveImagePath(ref: string, baseDir: string): string | null {
  const slug = path.basename(baseDir);
  const section = path.basename(path.dirname(baseDir)); // 'blog' | 'projects' | …
  const candidates = [
    path.isAbsolute(ref) ? path.join(publicRoot, ref) : path.join(baseDir, ref),
    path.join(publicRoot, ref.replace(/^\//, '')),
    path.join(baseDir, ref),
    // content/images mirror — posts: content/images/<slug>/…
    path.join(contentRoot, 'images', slug, ref),
    // content/images mirror — projects: content/images/projects/<slug>/…
    path.join(contentRoot, 'images', section, slug, ref),
    // public/content-images mirrors of both
    path.join(publicRoot, 'content-images', slug, ref),
    path.join(publicRoot, 'content-images', section, slug, ref),
  ];
  return candidates.find((c) => existsSync(c)) ?? null;
}

const mediaCache = new Map<string, number>();

/**
 * Upload an image into Media once (cached by resolved path). Returns Media id.
 *
 * NOT idempotent across runs: the cache is per-process and there's no lookup of
 * already-uploaded Media, so a second import re-uploads every image (Payload
 * de-duplicates the *filename*, so `hero.jpg` becomes `hero-1.jpg`) and repoints
 * the content at the new docs, orphaning the previous ones. Re-running the
 * import is otherwise safe — records upsert by slug — so the intended workflow
 * is: re-import, then `npm run -w apps/site-shell prune-media` to drop the
 * orphans (it deletes via the Local API, so the generated size files go too).
 */
async function uploadMedia(
  cms: Payload,
  ref: string | undefined,
  alt: string,
  baseDir: string,
): Promise<number | null> {
  if (!ref) return null;
  const filePath = resolveImagePath(ref, baseDir);
  if (!filePath) {
    console.warn(`  ! image not found: ${ref} (base ${baseDir})`);
    return null;
  }
  const cached = mediaCache.get(filePath);
  if (cached) return cached;

  try {
    const created = await cms.create({
      collection: 'media',
      data: { alt: alt || path.basename(filePath) },
      filePath,
    });
    const id = created.id;
    mediaCache.set(filePath, id);
    return id;
  } catch (err) {
    // Don't let one bad asset (e.g. a placeholder file with an image extension)
    // abort the record; import it without the image and log for follow-up.
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`  ! media upload failed for ${ref}: ${message}`);
    return null;
  }
}

const IMAGE_RE = /<Image\s+([^>]*?)\/?>(?:<\/Image>)?/g;
const PLAYLIST_RE = /<PlaylistEmbed\s+([^>]*?)\/?>(?:<\/PlaylistEmbed>)?/g;
/**
 * Fenced code blocks. Matched (and extracted) BEFORE the markdown converter
 * sees them: this richtext version has no block-level code feature, so
 * `convertMarkdownToLexical` leaves a fence as literal ``` text in a paragraph
 * with its indentation collapsed. Captures the info string and the raw body.
 */
const CODE_RE = /^```([^\n`]*)\n([\s\S]*?)^```[ \t]*$/gm;
// Project `details` embed custom diagram components by name (no attributes).
const DIAGRAM_NAMES = ['ClimaxFlowDiagram', 'MaverickFlowDiagram', 'MaverickInnovations'];
const DIAGRAM_RE = new RegExp(`<(${DIAGRAM_NAMES.join('|')})\\b[^>]*/?>(?:</\\1>)?`, 'g');

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*["'{]([^"'}]+)["'}]`));
  return m?.[1];
}

type LexicalNode = Record<string, unknown>;

let blockId = 0;
/**
 * Build a Lexical block node. Payload requires each block to carry a unique
 * `id` (and a `blockName`) in its `fields`; without them the block is dropped
 * on save. Ids only need to be unique within the document.
 */
function blockNode(fields: Record<string, unknown>): LexicalNode {
  blockId += 1;
  return {
    type: 'block',
    version: 2,
    format: '',
    fields: { id: `blk-${blockId.toString().padStart(6, '0')}`, blockName: '', ...fields },
  };
}

/**
 * Convert an MDX body (prose + <Image>/<PlaylistEmbed>) into a single Lexical
 * root. Prose segments are converted with Payload's markdown converter; the two
 * component types become Lexical blocks referencing uploaded Media.
 */
async function bodyToLexical(
  cms: Payload,
  editorConfig: Awaited<ReturnType<typeof editorConfigFactory.default>>,
  body: string,
  baseDir: string,
): Promise<LexicalNode> {
  // Split the body into prose and component tokens, preserving order.
  type TokenKind = 'prose' | 'image' | 'playlist' | 'diagram' | 'code';
  const tokens: Array<{ kind: TokenKind; value: string; language?: string | undefined }> = [];
  let cursor = 0;
  const matches: Array<{
    index: number;
    length: number;
    kind: Exclude<TokenKind, 'prose'>;
    raw: string;
    language?: string;
  }> = [];
  // Code fences first: their ranges mask the component scans below, so a
  // component *shown as an example inside* a fence stays literal text instead
  // of being reconstructed as a real block.
  const codeRanges: Array<[number, number]> = [];
  for (const m of body.matchAll(CODE_RE)) {
    const index = m.index ?? 0;
    matches.push({
      index,
      length: m[0].length,
      kind: 'code',
      raw: m[2] ?? '',
      language: (m[1] ?? '').trim(),
    });
    codeRanges.push([index, index + m[0].length]);
  }
  const insideCode = (i: number): boolean => codeRanges.some(([s, e]) => i >= s && i < e);

  for (const m of body.matchAll(IMAGE_RE)) {
    if (insideCode(m.index ?? 0)) continue;
    matches.push({ index: m.index ?? 0, length: m[0].length, kind: 'image', raw: m[0] });
  }
  for (const m of body.matchAll(PLAYLIST_RE)) {
    if (insideCode(m.index ?? 0)) continue;
    matches.push({ index: m.index ?? 0, length: m[0].length, kind: 'playlist', raw: m[0] });
  }
  for (const m of body.matchAll(DIAGRAM_RE)) {
    if (insideCode(m.index ?? 0)) continue;
    matches.push({ index: m.index ?? 0, length: m[0].length, kind: 'diagram', raw: m[0] });
  }
  matches.sort((a, b) => a.index - b.index);

  for (const match of matches) {
    if (match.index > cursor) {
      tokens.push({ kind: 'prose', value: body.slice(cursor, match.index) });
    }
    tokens.push({ kind: match.kind, value: match.raw, language: match.language });
    cursor = match.index + match.length;
  }
  if (cursor < body.length) tokens.push({ kind: 'prose', value: body.slice(cursor) });

  const children: LexicalNode[] = [];
  for (const token of tokens) {
    if (token.kind === 'prose') {
      const trimmed = token.value.trim();
      if (!trimmed) continue;
      const root = convertMarkdownToLexical({ editorConfig, markdown: trimmed });
      const rootChildren = (root?.root?.children ?? []) as LexicalNode[];
      children.push(...rootChildren);
    } else if (token.kind === 'image') {
      const src = attr(token.value, 'src');
      const alt = attr(token.value, 'alt') ?? '';
      const caption = attr(token.value, 'caption');
      const mediaId = await uploadMedia(cms, src, alt, baseDir);
      children.push(
        blockNode({ blockType: 'image', image: mediaId, alt, caption: caption ?? null }),
      );
    } else if (token.kind === 'code') {
      // Trailing newline before the closing fence is an artifact of the fence,
      // not part of the source.
      children.push(
        blockNode({
          blockType: 'code',
          language: token.language || null,
          code: token.value.replace(/\n$/, ''),
        }),
      );
    } else if (token.kind === 'playlist') {
      const playlistId = attr(token.value, 'id') ?? attr(token.value, 'playlistId') ?? '';
      children.push(blockNode({ blockType: 'playlistEmbed', playlistId }));
    } else {
      const component = /<(\w+)/.exec(token.value)?.[1] ?? '';
      children.push(blockNode({ blockType: 'projectDiagram', component }));
    }
  }

  return {
    root: {
      type: 'root',
      children,
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
    },
  };
}

async function upsert(
  cms: Payload,
  collection: 'posts' | 'projects' | 'merch',
  slug: string,
  data: Record<string, unknown>,
): Promise<void> {
  const existing = await cms.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    pagination: false,
  });
  if (existing.docs[0]) {
    // Union collection slug + dynamic data: cast past Payload's per-slug generics.
    await cms.update({ collection, id: existing.docs[0].id, data } as Parameters<
      typeof cms.update
    >[0]);
    console.log(`  ~ updated ${collection}/${slug}`);
  } else {
    await cms.create({ collection, data: { ...data, slug } } as Parameters<typeof cms.create>[0]);
    console.log(`  + created ${collection}/${slug}`);
  }
}

function listDirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => statSync(path.join(dir, name)).isDirectory());
}

/**
 * Optional section filter: `IMPORT_ONLY=posts` (comma-separated, e.g.
 * `posts,projects`) restricts the run to those sections. Added so one section
 * can be (re-)imported on its own — the sections are independent, and a
 * targeted re-run beats re-touching every record. Unset imports everything.
 */
const only = (process.env.IMPORT_ONLY ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const wants = (section: 'posts' | 'projects' | 'merch'): boolean =>
  only.length === 0 || only.includes(section);

const failures: string[] = [];

/** Run one record's import; record (don't rethrow) failures so the rest proceed. */
async function tryImport(label: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    const message = err instanceof Error ? (err.stack ?? err.message) : String(err);
    failures.push(`${label}: ${message}`);
    console.error(`  ! FAILED ${label}: ${message.split('\n')[0]}`);
  }
}

/** Flush stdout/stderr (lost otherwise when process.exit truncates a pipe) then exit. */
async function flushAndExit(code: number): Promise<never> {
  await new Promise<void>((resolve) => process.stdout.write('', () => resolve()));
  await new Promise<void>((resolve) => process.stderr.write('', () => resolve()));
  process.exit(code);
}

async function main(): Promise<void> {
  const cms = await getPayload({ config });
  const editorConfig = await editorConfigFactory.default({ config: cms.config });

  // ── Posts ─────────────────────────────────────────────────────────────────
  if (wants('posts')) {
    console.log('Importing posts…');
    for (const slug of listDirs(path.join(contentRoot, 'blog'))) {
      const dir = path.join(contentRoot, 'blog', slug);
      const file = ['index.mdx', 'index.md'].map((f) => path.join(dir, f)).find(existsSync);
      if (!file) continue;
      await tryImport(`posts/${slug}`, async () => {
        const { fm, content } = parseFrontmatter<PostFrontmatter>(file);
        const heroId = fm.hero?.src
          ? await uploadMedia(cms, fm.hero.src, fm.hero.alt ?? '', dir)
          : null;
        const body = await bodyToLexical(cms, editorConfig, content, dir);
        await upsert(cms, 'posts', slug, {
          title: fm.title,
          date: toNoonUtc(fm.date ?? new Date()),
          description: fm.description ?? '',
          hero: fm.hero
            ? {
                image: heroId,
                alt: fm.hero.alt ?? null,
                caption: fm.hero.caption ?? null,
                focalPoint: fm.hero.focalPoint ?? null,
              }
            : undefined,
          body,
          _status: 'published',
        });
      });
    }
  }

  // ── Projects ────────────────────────────────────────────────────────────────
  if (wants('projects')) {
    console.log('Importing projects…');
    for (const slug of listDirs(path.join(contentRoot, 'projects'))) {
      const dir = path.join(contentRoot, 'projects', slug);
      const file = ['index.md', 'index.mdx'].map((f) => path.join(dir, f)).find(existsSync);
      if (!file) continue;
      await tryImport(`projects/${slug}`, async () => {
        const { fm, content } = parseFrontmatter<ProjectFrontmatter>(file);
        const heroId = fm.hero?.src
          ? await uploadMedia(cms, fm.hero.src, fm.hero.alt ?? '', dir)
          : null;
        const details = content.trim()
          ? await bodyToLexical(cms, editorConfig, content, dir)
          : null;
        await upsert(cms, 'projects', slug, {
          name: fm.name,
          status: fm.status ?? null,
          summary: fm.summary ?? '',
          tags: (fm.tags ?? []).map((tag) => ({ tag })),
          links: (fm.links ?? []).map((l) => ({
            label: l.label,
            url: l.url,
            type: l.type ?? 'secondary',
          })),
          hero: fm.hero ? { image: heroId, alt: fm.hero.alt ?? null } : undefined,
          order: typeof fm.order === 'number' ? fm.order : null,
          tier: fm.tier ?? 'core',
          details,
          _status: 'published',
        });
      });
    }
  }

  // ── Merch ─────────────────────────────────────────────────────────────────
  if (wants('merch')) {
    console.log('Importing merch…');
    const merchFile = path.join(contentRoot, 'merch', 'products.json');
    if (existsSync(merchFile)) {
      const { products } = JSON.parse(readFileSync(merchFile, 'utf8')) as {
        products: MerchProduct[];
      };
      for (const p of products) {
        await tryImport(`merch/${p.slug}`, async () => {
          const heroId = await uploadMedia(
            cms,
            p.heroImage?.url,
            p.heroImage?.alt ?? '',
            publicRoot,
          );
          const gallery: { image: number | null; alt: string }[] = [];
          for (const g of p.galleryImages ?? []) {
            const gid = await uploadMedia(cms, g.url, g.alt ?? '', publicRoot);
            gallery.push({ image: gid, alt: g.alt ?? '' });
          }
          await upsert(cms, 'merch', p.slug, {
            name: p.name,
            shortDescription: p.shortDescription,
            longDescription: p.longDescription,
            priceDisplay: p.priceDisplay,
            heroImage: { image: heroId, alt: p.heroImage?.alt ?? '' },
            galleryImages: gallery,
            status: p.status,
            sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : 0,
            _status: 'published',
          });
        });
      }
    }
  }

  if (failures.length > 0) {
    console.error(`\nImport finished with ${failures.length} failure(s):`);
    for (const f of failures) console.error(`  - ${f.split('\n')[0]}`);
    // Full stacks are verbose; write them to IMPORT_LOG when set for debugging.
    if (process.env.IMPORT_LOG) writeFileSync(process.env.IMPORT_LOG, failures.join('\n\n'));
    await flushAndExit(1);
  }
  console.log('Import complete. Run `npm run verify-slugs` to confirm URL parity.');
  await flushAndExit(0);
}

main().catch(async (err: unknown) => {
  console.error('Import failed:', err);
  await flushAndExit(1);
});
