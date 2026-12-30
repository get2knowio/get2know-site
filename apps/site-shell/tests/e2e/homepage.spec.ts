import { expect, test, type Page } from '@playwright/test';

import { serious } from './axe';

/**
 * The homepage's band (spec 017), on a finished static site made from content
 * with homepage projects in it. specs/017-homepage/quickstart.md has how.
 */
const tabsOf = (page: Page) => page.getByRole('tab');
const heading = (page: Page) => page.locator('.site-band h2 > .sr-only');

async function open(page: Page, atLeast = 2): Promise<number> {
  await page.goto('/', { waitUntil: 'networkidle' });
  const count = await tabsOf(page).count();
  test.skip(count < atLeast, `needs ${atLeast} tabs, and this site has ${count}`);
  return count;
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of [360, 768, 1280]) {
    test(`every tab holds together at ${width}px, ${theme}`, async ({ browser }) => {
      test.setTimeout(90_000);
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      const count = await open(page);
      const grounds = new Set<string>();
      for (let i = 0; i < count; i += 1) {
        const tab = tabsOf(page).nth(i);
        await tab.click();
        await page.waitForTimeout(250);
        const at = (await tab.textContent()) ?? '';
        const shape = await page.evaluate(() => {
          const band = document.querySelector<HTMLElement>('.site-band');
          if (!band) throw new Error('no band');
          const box = band.getBoundingClientRect();
          const inside = [...band.querySelectorAll<HTMLElement>('h2 *, .site-band__tab, .site-band__tab *, [data-shown] *')]
            .filter((el) => getComputedStyle(el).visibility === 'visible' && !el.closest('.sr-only, pre'))
            .filter((el) => {
              const { left, right, bottom } = el.getBoundingClientRect();
              return left < box.left - 0.5 || right > box.right + 0.5 || bottom > box.bottom + 0.5;
            })
            .map((el) => el.outerHTML.slice(0, 80));
          const rows = [...band.querySelectorAll('.site-band__tab')].map((el) => el.getBoundingClientRect());
          return {
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            cutOff: inside,
            uneven: rows.some((a) => rows.some((b) => a.top === b.top && Math.abs(a.height - b.height) > 0.5)),
          };
        });
        expect.soft(shape, at).toEqual({ over: 0, cutOff: [], uneven: false });
        expect.soft(await serious(page), at).toEqual([]);
        // The logo's 2 is the color of the band.
        const colors = await page.evaluate(() => [
          getComputedStyle(document.querySelector('.site-band') as Element).backgroundColor,
          getComputedStyle(document.querySelector('.g2k-nav .g2k-logo__square') as Element).fill,
        ]);
        expect.soft(colors[1], at).toBe(colors[0]);
        grounds.add(colors[0] ?? '');
      }
      expect(grounds.size).toBeGreaterThan(1);
      await context.close();
    });
  }
}

test('works by keyboard, and a tab leads on to its project', async ({ page }) => {
  await open(page);
  await tabsOf(page).first().focus();
  await page.keyboard.press('End');
  await expect(tabsOf(page).last()).toBeFocused();
  await expect(tabsOf(page).last()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(tabsOf(page).first()).toBeFocused();
  await page.keyboard.press('Tab');
  const link = page.locator('.site-band__link:focus');
  await expect(link).toBeInViewport();
  const href = await link.getAttribute('href');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  // The project's page keeps the logo's 2 in its color.
  const ground = await page.locator('.site-project-hero').evaluate((hero) => getComputedStyle(hero).backgroundColor);
  await expect(page.locator('.g2k-nav .g2k-logo__square')).toHaveCSS('fill', ground);
  // Anywhere else, the logo has the studio's own colors again.
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Blog' }).click();
  await expect(page).toHaveURL(/\/blog$/);
  const ink = await page.locator('body').evaluate((body) => getComputedStyle(body).color);
  await expect(page.locator('.g2k-nav .g2k-logo__square')).toHaveCSS('fill', ink);
});

for (const width of [360, 1280]) {
  test(`moves by itself without moving the page at ${width}px`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await page.mouse.move(0, 0);
    const first = await heading(page).textContent();
    const seen = await page.evaluate(async () => {
      const below = document.querySelector('.site-latest');
      const tops = new Set<number>();
      const end = performance.now() + 19_000;
      while (performance.now() < end) {
        tops.add(Math.round((below?.getBoundingClientRect().top ?? 0) + window.scrollY));
        await new Promise(requestAnimationFrame);
      }
      return { tops: [...tops], said: document.querySelector('.site-band [aria-live]')?.textContent };
    });
    expect(seen).toEqual({ tops: [expect.any(Number)], said: '' });
    expect(await heading(page).textContent()).not.toBe(first);
    await page.getByRole('button', { name: /^Stop moving/ }).click();
    await page.mouse.move(0, 0);
    const stopped = await heading(page).textContent();
    await page.waitForTimeout(9_000);
    expect(await heading(page).textContent()).toBe(stopped);
  });
}

test('stays still for someone who asked for less motion', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.getByRole('button', { name: /moving/ })).toHaveCount(0);
  const before = await page.locator('.site-band').innerHTML();
  await page.waitForTimeout(30_000);
  expect(await page.locator('.site-band').innerHTML()).toBe(before);
});

test('without JavaScript, every tab is a link that works', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  const links = page.locator('.site-band__tab');
  const hrefs = await links.evaluateAll((all) => all.map((el) => el.getAttribute('href') ?? ''));
  test.skip(hrefs.length === 0, 'this site has no homepage projects');
  for (const href of hrefs.slice(0, -1)) expect((await page.request.get(href)).status(), href).toBe(200);
  await links.last().click();
  await expect(page.locator('#whats-next')).toBeInViewport();
  await expect(page.getByRole('button')).toHaveCount(0);
  await context.close();
});

test('its pictures are there, and nothing it asks for is missing', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  const count = await open(page);
  for (let i = 0; i < count; i += 1) {
    await tabsOf(page).nth(i).click();
    const broken = page.locator('.site-band__panel[data-shown] img');
    for (const img of await broken.all()) {
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    }
  }
  expect(missing).toEqual([]);
});
