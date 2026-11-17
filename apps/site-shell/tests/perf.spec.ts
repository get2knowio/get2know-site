import { expect, test } from '@playwright/test';

/**
 * SC-004 — Lightweight performance tripwire.
 *
 * This is intentionally a coarse regression guard, NOT a precise performance
 * budget: it reads the browser's Navigation Timing API and asserts that
 * DOMContentLoaded lands under a generous threshold. It exists to catch gross
 * regressions (e.g. a page that suddenly blocks for seconds), not to enforce
 * Core Web Vitals.
 *
 * NOTE: A full Lighthouse / Core-Web-Vitals audit is the authoritative gate for
 * SC-004. This test only flags obvious regressions in CI without flakiness.
 *
 * Skips gracefully when the base URL is unreachable.
 */

const BASE_URL =
  process.env.E2E_BASE_URL || process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

// Generous ceiling so this is a tripwire, not a flaky budget.
const DCL_THRESHOLD_MS = 4000;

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

const PATHS = [
  { name: 'home', path: '/' },
  { name: 'blog-post', path: '/blog/remo-introduction' },
];

let reachable = false;

test.beforeAll(async () => {
  reachable = await isReachable(url('/'));
});

test.describe('SC-004 — performance tripwire', () => {
  test.beforeEach(() => {
    test.skip(!reachable, `Base URL ${BASE_URL} is unreachable; skipping perf checks.`);
  });

  for (const { name, path } of PATHS) {
    test(`DOMContentLoaded is under ${DCL_THRESHOLD_MS}ms: ${name}`, async ({ page }) => {
      await page.goto(url(path), { waitUntil: 'load' });

      const domContentLoaded = await page.evaluate(() => {
        const [nav] = performance.getEntriesByType(
          'navigation',
        ) as PerformanceNavigationTiming[];
        if (nav && nav.domContentLoadedEventEnd > 0) {
          // Navigation Timing Level 2: values are relative to timeOrigin.
          return nav.domContentLoadedEventEnd - nav.startTime;
        }
        // Fallback to the deprecated legacy timing API.
        const t = performance.timing;
        return t.domContentLoadedEventEnd - t.navigationStart;
      });

      expect(
        domContentLoaded,
        `${path} DOMContentLoaded (${Math.round(domContentLoaded)}ms) exceeded tripwire`,
      ).toBeLessThan(DCL_THRESHOLD_MS);
    });
  }
});
