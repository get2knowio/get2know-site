import { expect, test } from '@playwright/test';

/**
 * US1 — draft preview (FR-016), against a live CMS editing server.
 *
 * Skipped unless CMS_BASE_URL points at a running Payload instance. It also
 * needs a draft to look at: set PREVIEW_DRAFT_SLUG to a post that has an
 * unpublished draft version (`preview-smoke-draft` is the seed used during
 * development).
 *
 * These assertions encode two regressions worth keeping fixed:
 *  1. `/preview/blog/<slug>` must render the draft — with the site's own
 *     design, not a CMS-flavoured approximation.
 *  2. `/blog/<slug>` must NOT render an unpublished post. The Local API runs
 *     with `overrideAccess: true`, so collection access control does not filter
 *     it — the query layer has to (see lib/cms/posts.ts).
 */

const CMS_BASE_URL = process.env.CMS_BASE_URL;
const DRAFT_SLUG = process.env.PREVIEW_DRAFT_SLUG;

function cmsUrl(path: string): string {
  return new URL(path, CMS_BASE_URL).toString();
}

test.describe('US1 — draft preview', () => {
  test.skip(
    !CMS_BASE_URL || !DRAFT_SLUG,
    'Set CMS_BASE_URL and PREVIEW_DRAFT_SLUG (a post with an unpublished draft) to run.',
  );

  test('the preview route renders the draft in the real site design', async ({ page }) => {
    const response = await page.goto(cmsUrl(`/preview/blog/${DRAFT_SLUG}`), {
      waitUntil: 'domcontentloaded',
    });

    expect(response?.status(), 'preview route should render').toBe(200);
    // The site chrome and the article itself, flagged as a draft render.
    await expect(page.locator('article[data-preview]')).toBeVisible();
    await expect(page.locator('header').first()).toBeVisible();
  });

  test('an unpublished post is not served at its public URL', async ({ page }) => {
    const response = await page.goto(cmsUrl(`/blog/${DRAFT_SLUG}`), {
      waitUntil: 'domcontentloaded',
    });

    expect(response?.status(), 'unpublished post must 404 publicly').toBe(404);
  });
});
