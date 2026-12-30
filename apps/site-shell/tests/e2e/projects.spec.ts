import { expect, test, type Page } from '@playwright/test';

import { serious } from './axe';

/**
 * The Projects page and every project's page (spec 018), on a finished static
 * site. specs/018-projects/quickstart.md has how to make one with projects in it.
 */
async function projectPaths(page: Page): Promise<string[]> {
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  return [...sitemap.matchAll(/<loc>[^<]*?(\/projects\/[^<]+)<\/loc>/g)].map(([, at = '']) => at);
}

/** Anything that sticks out of the colored box it is in, or is cut off by it. */
const cutOff = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.g2k-ground, .site-row, .site-facts, .site-step, .site-benefit')].flatMap((box) => {
      const edge = box.getBoundingClientRect();
      return [...box.querySelectorAll<HTMLElement>('*')]
        .filter((el) => !el.closest('.sr-only, pre') && el.getClientRects().length > 0)
        .filter((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return left < edge.left - 0.5 || right > edge.right + 0.5 || top < edge.top - 0.5 || bottom > edge.bottom + 0.5;
        })
        .map((el) => el.outerHTML.slice(0, 100));
    }),
  );

for (const theme of ['light', 'dark'] as const) {
  for (const width of [360, 768, 1280]) {
    test(`the Projects pages hold together at ${width}px, ${theme}`, async ({ browser }) => {
      test.setTimeout(110_000);
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      const missing: string[] = [];
      page.on('response', (response) => {
        if (response.status() >= 400) missing.push(response.url());
      });
      for (const at of ['/projects', ...(await projectPaths(page))]) {
        await page.goto(at, { waitUntil: 'networkidle' });
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect.soft(over, at).toBe(0);
        expect.soft(await cutOff(page), at).toEqual([]);
        expect.soft(await serious(page), at).toEqual([]);
        const empty = await page.locator('main :is(h1,h2,h3,p,li,dd,section)').evaluateAll((all) =>
          all
            .filter((el) => !el.textContent.trim() && !el.querySelector('img') && el.getAttribute('aria-live') === null)
            .map((el) => el.outerHTML.slice(0, 100)),
        );
        expect.soft(empty, at).toEqual([]);
        // The logo's 2 is the color of the project's band, if it has one of its own.
        const [band, square, hasOwn] = await page.evaluate(() => {
          const hero = document.querySelector('.site-project-hero');
          return [
            hero ? getComputedStyle(hero).backgroundColor : null,
            getComputedStyle(document.querySelector('.g2k-nav .g2k-logo__square') as Element).fill,
            document.querySelector('.site-project > style') !== null,
          ];
        });
        if (hasOwn) expect.soft(square, at).toBe(band);
      }
      expect(missing).toEqual([]);
      await context.close();
    });
  }
}

test('a family’s button shows that family, by keyboard too', async ({ page }) => {
  await page.goto('/projects');
  const buttons = page.getByRole('group', { name: 'Show projects by family' }).getByRole('button');
  test.skip((await buttons.count()) === 0, 'this site has projects in one family at most');
  const groups = page.locator('.site-family');
  const all = await groups.count();
  await buttons.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(groups.filter({ visible: true })).toHaveCount(1);
  await expect(page.locator('main [aria-live]')).toHaveText(/^Showing \d+ projects? in /);
  await buttons.first().click();
  await expect(groups.filter({ visible: true })).toHaveCount(all);
});

test('a card or a row opens its project wherever it is pressed', async ({ page }) => {
  await page.goto('/projects');
  const boxes = page.locator('.site-project-card, .site-row');
  const count = await boxes.count();
  test.skip(count === 0, 'this site has no projects');
  for (const i of new Set([0, count - 1])) {
    await page.goto('/projects');
    const href = await boxes.nth(i).getByRole('link').getAttribute('href');
    const box = await boxes.nth(i).boundingBox();
    await boxes.nth(i).click({ position: { x: (box?.width ?? 20) - 8, y: (box?.height ?? 20) - 8 } });
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  }
});

test('the path above a project leads back to its family', async ({ page }) => {
  for (const at of await projectPaths(page)) {
    await page.goto(at);
    const family = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').nth(1);
    if ((await family.count()) === 0) continue;
    const href = (await family.getAttribute('href')) ?? '';
    await family.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator(href.slice(href.indexOf('#')))).toBeInViewport();
    return;
  }
  test.skip(true, 'no project on this site has a family');
});

test('without JavaScript everything shows, and there is nothing to press that does nothing', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/projects');
  await expect(page.getByRole('button')).toHaveCount(0);
  for (const group of await page.locator('.site-family').all()) await expect(group).toBeVisible();
  await expect(page.locator('#whats-next')).toBeVisible();
  await context.close();
});
