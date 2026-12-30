/**
 * Amplify custom-rule generation for the static publish (spec 012).
 *
 * `deploy/amplify-redirects.json` is the source of truth for the rules the
 * static app serves. Most are fixed, but trailing-slash normalization CANNOT be
 * expressed generically on Amplify and has to be emitted one rule per page:
 *
 *   - `/<*>/` is rejected by the API outright:
 *     "The wildcard pattern in custom rules expression is invalid when followed
 *      by a \"/\""
 *   - a regex source (`</^(.*)\/$/>`) is accepted but does not substitute its
 *     capture group into the target, so it cannot strip the slash.
 *
 * Both were tried against the live app. Hence the `_generated` slot in that
 * file, which `expandCustomRules` replaces with the real rules.
 *
 * This matters because the old site normalized trailing slashes in Next
 * middleware, which the static export drops. Without these rules every
 * `/blog/<slug>/` link that exists in the wild 404s.
 */

/**
 * Pages that must NOT get a trailing-slash rule. `index` is the site root
 * (`/` already works); `404`/`_not-found` are error documents, never routes.
 */
export const NON_ROUTE_PAGES = new Set(['index', '404', '_not-found']);

/**
 * Ceiling on generated rules. Amplify's per-app rule list is finite, and a
 * runaway export (e.g. a stale tree that never got pruned) must fail loudly
 * here rather than have Amplify reject the whole rule set — which would leave
 * the app on its previous, now-stale rules while the content deploys anyway.
 */
export const MAX_GENERATED_RULES = 250;

export type CustomRule = { source: string; target: string; status: string };

/** The shape of an entry in deploy/amplify-redirects.json. */
export type RuleTemplateEntry = {
  _comment?: unknown;
  _generated?: unknown;
  source?: unknown;
  target?: unknown;
  status?: unknown;
};

/**
 * Route paths of every exported page, derived from `out/`-relative POSIX keys
 * with a leading slash. `/blog.html` -> `/blog`; `/blog/a-post.html` ->
 * `/blog/a-post`. Non-HTML keys and error documents are ignored.
 */
export function exportedRoutes(keys: string[]): string[] {
  const routes = keys
    .filter((key) => key.endsWith('.html'))
    .map((key) => key.replace(/\.html$/, ''))
    .filter((route) => !NON_ROUTE_PAGES.has(route.slice(1)));
  return [...new Set(routes)].sort();
}

/** One `/<path>/ -> /<path>` 301 per exported page. */
export function trailingSlashRules(keys: string[]): CustomRule[] {
  const routes = exportedRoutes(keys);
  if (routes.length > MAX_GENERATED_RULES) {
    throw new Error(
      `refusing to generate ${routes.length} trailing-slash rules (max ${MAX_GENERATED_RULES}) — ` +
        `out/ looks wrong; check the export before publishing`,
    );
  }
  return routes.map((route) => ({ source: `${route}/`, target: route, status: '301' }));
}

/**
 * A temporary forward to the Projects page for each project that was public and
 * has been taken down (spec 018, FR-027), with and without a slash at the end.
 * An address with a page of its own never forwards.
 */
export function withdrawnRules(slugs: readonly string[], keys: string[]): CustomRule[] {
  const routes = new Set(exportedRoutes(keys));
  return [...new Set(slugs)]
    .map((slug) => `/projects/${slug}`)
    .filter((route) => !routes.has(route))
    .sort()
    .flatMap((route) => [route, `${route}/`].map((source) => ({ source, target: '/projects', status: '302' })));
}

/**
 * Expand the committed template into the rule set to push. Documentation-only
 * entries (a `_comment` and nothing else) are dropped; the `_generated` slot
 * becomes the per-page trailing-slash rules, in place, so ordering relative to
 * the asset passthrough and the catch-all is whatever the file says. The
 * `withdrawn-projects` slot becomes the forwards, in the same way.
 */
export function expandCustomRules(
  template: RuleTemplateEntry[],
  exportKeys: string[],
  withdrawn: readonly string[] = [],
): CustomRule[] {
  const rules: CustomRule[] = [];
  let slotSeen = false;

  for (const entry of template) {
    if (entry._generated === 'trailing-slash') {
      slotSeen = true;
      rules.push(...trailingSlashRules(exportKeys));
      continue;
    }
    if (entry._generated === 'withdrawn-projects') {
      rules.push(...withdrawnRules(withdrawn, exportKeys));
      continue;
    }
    if (typeof entry.source === 'string' && typeof entry.target === 'string') {
      rules.push({ source: entry.source, target: entry.target, status: String(entry.status) });
    }
  }

  // A missing slot is the exact failure mode this module exists to prevent: the
  // rules would apply cleanly and trailing-slash URLs would silently 404.
  if (!slotSeen) {
    throw new Error(
      'no {"_generated":"trailing-slash"} entry in the redirect template — ' +
        'trailing-slash URLs would silently 404',
    );
  }
  return rules;
}
