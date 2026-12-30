import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  MAX_GENERATED_RULES,
  expandCustomRules,
  exportedRoutes,
  trailingSlashRules,
  withdrawnRules,
  type RuleTemplateEntry,
} from '@/lib/build/amplify-rules';

/**
 * The static export drops the Next middleware that used to normalize trailing
 * slashes, so `/blog/<slug>/` only keeps working because deploy-static pushes
 * an explicit 301 for every exported page.
 *
 * That has to be generated per page. Amplify rejects `/<*>/` outright
 * ("The wildcard pattern in custom rules expression is invalid when followed by
 * a \"/\"") and silently fails to substitute a regex capture group into the
 * target, so neither shorthand works. These tests pin the generation, and pin
 * the guards against the way this class of bug actually shipped: a redirect
 * rule that was invalid, and therefore absent, for months without anyone
 * noticing.
 */

/** The committed template's shape, reduced to what the expansion cares about. */
const TEMPLATE = [
  { _comment: 'file-level docs, no rule' },
  { source: 'https://get2know.io/<*>', target: 'https://www.get2know.io/<*>', status: '301' },
  { source: '</^[^.]+\\.(css|js)$/>', target: '/<*>', status: '200' },
  { _comment: 'slot docs', _generated: 'trailing-slash' },
  { source: '/<*>', target: '/404.html', status: '404-200' },
];

const EXPORT_KEYS = [
  '/index.html',
  '/blog.html',
  '/projects.html',
  '/blog/a-where-and-a-prayer.html',
  '/blog/ai-grocery-savings.html',
  '/projects/remo.html',
  '/404.html',
  '/_not-found.html',
  '/media/hero.jpg',
  '/_next/static/chunks/abc.js',
];

describe('committed deploy/amplify-redirects.json', () => {
  // Reads the real file, not the TEMPLATE copy above, so editing the rules
  // can't drift away from what these tests pin.
  const committed = JSON.parse(
    readFileSync(join(__dirname, '../../../../deploy/amplify-redirects.json'), 'utf8'),
  ) as RuleTemplateEntry[];
  const rules = expandCustomRules(committed, EXPORT_KEYS);

  it('redirects the bare apex to www, ahead of every other rule', () => {
    // The wildcard form alone never matched the live apex (every path returned
    // 200), so the bare root rule must exist and must come first.
    expect(rules.at(0)).toEqual({
      source: 'https://get2know.io',
      target: 'https://www.get2know.io',
      status: '301',
    });
  });

  it('also redirects apex subpaths, right after the bare rule', () => {
    expect(rules.at(1)).toEqual({
      source: 'https://get2know.io/<*>',
      target: 'https://www.get2know.io/<*>',
      status: '301',
    });
  });

  it('keeps all apex rules before the asset passthrough and catch-all', () => {
    const lastApex = rules.map((r) => r.source.startsWith('https://get2know.io')).lastIndexOf(true);
    const firstOther = rules.findIndex((r) => !r.source.startsWith('https://get2know.io'));
    expect(lastApex).toBeLessThan(firstOther);
  });
});

describe('projects that were taken down (spec 018, FR-027)', () => {
  const committed = JSON.parse(
    readFileSync(join(__dirname, '../../../../deploy/amplify-redirects.json'), 'utf8'),
  ) as RuleTemplateEntry[];

  it('forwards their addresses for now, ahead of the "not found" page', () => {
    const rules = expandCustomRules(committed, EXPORT_KEYS, ['lantern']);
    expect(rules.slice(-3)).toEqual([
      { source: '/projects/lantern', target: '/projects', status: '302' },
      { source: '/projects/lantern/', target: '/projects', status: '302' },
      expect.objectContaining({ source: '/<*>' }),
    ]);
  });

  it('never forwards an address that has a page again', () => {
    expect(withdrawnRules(['remo', 'lantern', 'lantern'], EXPORT_KEYS).map(({ source }) => source)).toEqual([
      '/projects/lantern',
      '/projects/lantern/',
    ]);
  });
});

describe('exportedRoutes', () => {
  it('derives route paths from exported html, ignoring assets', () => {
    expect(exportedRoutes(EXPORT_KEYS)).toEqual([
      '/blog',
      '/blog/a-where-and-a-prayer',
      '/blog/ai-grocery-savings',
      '/projects',
      '/projects/remo',
    ]);
  });

  it('never emits a route for the root or the error documents', () => {
    // `/` already works without a rule, and 404.html / _not-found.html are
    // error documents — a `/404/` -> `/404` redirect would be nonsense.
    const routes = exportedRoutes(EXPORT_KEYS);
    expect(routes).not.toContain('/index');
    expect(routes).not.toContain('/404');
    expect(routes).not.toContain('/_not-found');
  });

  it('deduplicates', () => {
    expect(exportedRoutes(['/blog.html', '/blog.html'])).toEqual(['/blog']);
  });
});

describe('trailingSlashRules', () => {
  it('emits a 301 from the slashed path to the bare path', () => {
    expect(trailingSlashRules(['/blog/ai-grocery-savings.html'])).toEqual([
      { source: '/blog/ai-grocery-savings/', target: '/blog/ai-grocery-savings', status: '301' },
    ]);
  });

  it('refuses a runaway export rather than letting Amplify reject the set', () => {
    // Amplify rejecting the whole rule set would leave the app on its previous
    // rules while the content deployed anyway — stale rules, fresh content.
    const tooMany = Array.from(
      { length: MAX_GENERATED_RULES + 1 },
      (_, i) => `/blog/post-${i}.html`,
    );
    expect(() => trailingSlashRules(tooMany)).toThrow(/refusing to generate/);
  });
});

describe('expandCustomRules', () => {
  it('expands the slot in place, preserving surrounding rule order', () => {
    const rules = expandCustomRules(TEMPLATE, EXPORT_KEYS);

    // Order is load-bearing: Amplify stops at the first match, so the asset
    // passthrough must precede the generated rules and the catch-all must
    // follow them.
    expect(rules.at(0)?.target).toBe('https://www.get2know.io/<*>');
    expect(rules.at(1)?.status).toBe('200');
    expect(rules.slice(2, -1).every((r) => r.status === '301')).toBe(true);
    expect(rules.at(-1)).toEqual({
      source: '/<*>',
      target: '/404.html',
      status: '404-200',
    });
  });

  it('drops documentation-only entries', () => {
    const rules = expandCustomRules(TEMPLATE, EXPORT_KEYS);
    expect(rules.every((r) => typeof r.source === 'string' && typeof r.target === 'string')).toBe(
      true,
    );
    expect(rules).toHaveLength(2 + exportedRoutes(EXPORT_KEYS).length + 1);
  });

  it('throws if the slot is missing rather than silently 404ing every slashed url', () => {
    const withoutSlot = TEMPLATE.filter((e) => !('_generated' in e));
    expect(() => expandCustomRules(withoutSlot, EXPORT_KEYS)).toThrow(/_generated/);
  });

  it('keeps the catch-all at 404-200', () => {
    // Verified against the live app: status "404" performs a 302 to /404.html
    // which then returns 200 (a soft-404 crawlers index as real content), and
    // omitting the rule yields a 404 with an EMPTY body. Only 404-200 gives a
    // true 404 status with the real page body.
    const catchAll = expandCustomRules(TEMPLATE, EXPORT_KEYS).at(-1);
    expect(catchAll?.status).toBe('404-200');
  });
});
