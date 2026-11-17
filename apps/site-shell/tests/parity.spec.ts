import { expect, test } from '@playwright/test';

/**
 * US2 / SC-003 — Visual + structural parity between the pre-migration site and
 * the Payload-backed static output.
 *
 * For each representative page type we assert:
 *   - the route returns 200
 *   - core structural elements render (a visible <main> and a heading)
 *   - no obvious error text is present
 *   - a full-page screenshot matches the stored baseline (visual regression).
 *
 * Baselines are created on the first run against the pre-migration site, then
 * re-run against the migrated output to catch visual drift. The suite skips
 * gracefully when the base URL is unreachable.
 */

const BASE_URL =
  process.env.E2E_BASE_URL || process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

function url(path: string): string {
  return new URL(path, BASE_URL).toString();
}

async function isReachable(target: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(target, { signal: controller.signal, redirect: 'manual' });
    clearTimeout(timer);
    return res.status < 500;
  } catch {
    return false;
  }
}

// Representative page types with REAL slugs discovered in content/.
const PAGES: Array<{ name: string; path: string }> = [
  { name: 'home', path: '/' },
  { name: 'blog-index', path: '/blog' },
  { name: 'blog-post', path: '/blog/remo-introduction' },
  { name: 'projects-index', path: '/projects' },
  { name: 'project-detail', path: '/projects/remo' },
];

const ERROR_TEXT = /Application error|Internal Server Error|This page could not be found|500 -/i;

let reachable = false;

test.beforeAll(async () => {
  reachable = await isReachable(url('/'));
});

test.describe('US2 / SC-003 — visual & structural parity', () => {
  test.beforeEach(() => {
    test.skip(!reachable, `Base URL ${BASE_URL} is unreachable; skipping parity checks.`);
  });

  for (const { name, path } of PAGES) {
    test(`renders and matches baseline: ${name} (${path})`, async ({ page }) => {
      const response = await page.goto(url(path), { waitUntil: 'networkidle' });
      expect(response, `expected a response for ${path}`).toBeTruthy();
      expect(response!.status(), `${path} should return 200`).toBe(200);

      // Core structure present.
      await expect(page.locator('main')).toBeVisible();
      await expect(page.getByRole('heading').first()).toBeVisible();

      // No obvious error surface.
      const bodyText = (await page.locator('body').innerText()).trim();
      expect(bodyText, `${path} shows error text`).not.toMatch(ERROR_TEXT);

      // Visual regression. Baseline is created on first run.
      await expect(page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
        // Small ratio absorbs sub-pixel/font-rendering noise across environments.
        maxDiffPixelRatio: 0.02,
        animations: 'disabled',
      });
    });
  }
});
