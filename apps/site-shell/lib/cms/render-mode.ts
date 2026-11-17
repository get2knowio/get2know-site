import { connection } from 'next/server';

/**
 * DB-reading routes appear in BOTH builds:
 *  - the static export (STATIC_EXPORT=1, has a DB) prerenders them, as before;
 *  - the CMS server image builds with NO database (Postgres is a sibling
 *    container that only exists at runtime), so it must defer these to
 *    on-demand rendering and hit the DB at request time instead.
 *
 * The `dynamic` route-segment config can't express this — Turbopack requires a
 * static string literal, not a `process.env` expression. So we opt out of
 * prerendering imperatively: awaiting `connection()` marks the route dynamic.
 * In export mode we skip it, leaving the route statically prerendered.
 *
 * Call this at the top of a Server Component / route handler / sitemap, before
 * any CMS read.
 */
export async function deferToRuntimeUnlessStaticExport(): Promise<void> {
  if (process.env.STATIC_EXPORT !== '1') {
    await connection();
  }
}
