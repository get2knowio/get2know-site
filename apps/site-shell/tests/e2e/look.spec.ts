import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { expect, test, type Page } from '@playwright/test';

/**
 * The look of every page (spec 016): run it against a finished static site.
 * specs/016-new-look/quickstart.md has the two commands.
 */
const WIDTHS = [360, 768, 1280];
const THEMES = ['light', 'dark'] as const;

// eslint-config-next already brings axe-core along, so it isn't a dependency of ours.
const here = createRequire(path.resolve('package.json'));
const nextTo = (name: string) => createRequire(here.resolve(name));
const plugin = nextTo('eslint-config-next').resolve('eslint-plugin-jsx-a11y');
const axeSource = readFileSync(createRequire(plugin).resolve('axe-core/axe.min.js'), 'utf8');

interface AxeResult {
  violations: { id: string; impact: string; nodes: { target: string[]; failureSummary: string }[] }[];
}

async function serious(page: Page): Promise<string[]> {
  await page.evaluate(axeSource);
  const result = await page.evaluate(
    () => (window as unknown as { axe: { run: () => Promise<unknown> } }).axe.run(),
  );
  return (result as AxeResult).violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.failureSummary}`));
}

async function everyPath(page: Page): Promise<string[]> {
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc = '']) => new URL(loc).pathname);
  expect(paths.length).toBeGreaterThan(3);
  return [...paths, '/no-such-page'];
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`every page holds together at ${width}px, ${theme}`, async ({ browser }) => {
      test.setTimeout(110_000);
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      const hosts = new Set<string>();
      const fonts = new Map<string, number>();
      page.on('request', (request) => hosts.add(new URL(request.url()).host));
      page.on('response', (response) => {
        if (response.url().endsWith('.woff2')) {
          void response.body().then((body) => fonts.set(response.url(), body.length));
        }
      });

      for (const at of await everyPath(page)) {
        fonts.clear();
        await page.goto(at, { waitUntil: 'networkidle' });
        const shape = await page.evaluate(() => ({
          over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          h1: document.querySelectorAll('h1').length,
          main: document.querySelectorAll('main').length,
          theme: document.documentElement.dataset.theme,
          scheme: getComputedStyle(document.documentElement).colorScheme,
          skipped: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
            .map((h) => Number(h.tagName[1]))
            .some((level, i, all) => level > (all[i - 1] ?? 0) + 1),
        }));
        expect.soft(shape, at).toEqual({ over: 0, h1: 1, main: 1, theme, scheme: theme, skipped: false });
        expect.soft(await serious(page), at).toEqual([]);
        expect.soft([...fonts.values()].reduce((sum, size) => sum + size, 0), `${at} fonts`).toBeLessThan(200_000);
      }
      expect([...hosts]).toEqual([new URL(page.url()).host]);
      await context.close();
    });
  }
}

test('follows the device until the visitor picks a theme, then remembers it', async ({ page }) => {
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await theme()).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(theme).toBe('dark');

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect.poll(theme).toBe('light');
  // The page's own first script sets the theme, before any of the body is parsed.
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.querySelector('main')) return;
      document.documentElement.dataset.first = document.documentElement.dataset.theme ?? 'none';
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/blog');
  expect(await theme()).toBe('light');
  expect(await page.evaluate(() => document.documentElement.dataset.first)).toBe('light');
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
});

test('on a phone, the menu works by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/projects');
  const menu = page.getByRole('navigation', { name: 'Primary' });
  await expect(menu.getByRole('link', { name: 'Blog' })).toBeHidden();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeInViewport();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu.getByRole('link', { name: 'Blog' })).toBeHidden();

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/blog$/);
  await expect(menu.getByRole('link', { name: 'Blog' })).toBeHidden();
});

test('without JavaScript the links stay in the bar and the buttons go', async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 740 },
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await page.goto('/');
  for (const name of ['Projects', 'Blog', 'GitHub (leaves this site)']) {
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name })).toBeVisible();
  }
  await expect(page.getByRole('button')).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(247, 246, 241)');
  await context.close();
});

test('everything to press is at least 44px high on a touch screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  for (const at of await everyPath(page)) {
    await page.goto(at);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('a, button')]
        .filter((el) => el.offsetParent && !el.closest('.g2k-prose') && el.getBoundingClientRect().height < 44)
        .map((el) => `${el.textContent} ${el.getBoundingClientRect().height}`),
    );
    expect.soft(small, at).toEqual([]);
  }
  await context.close();
});
