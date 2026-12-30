import { expect, test, type Page } from '@playwright/test';

import { serious } from './axe';

/**
 * The blog, its posts and About (spec 019), on a finished static site.
 * specs/019-blog-about/quickstart.md has how to make one with posts in it.
 */
async function pathsLike(page: Page, pattern: RegExp): Promise<string[]> {
  const sitemap = await (await page.request.get('/sitemap.xml')).text();
  return [...sitemap.matchAll(/<loc>https?:\/\/[^/<]+(\/[^<]*)<\/loc>/g)]
    .map(([, at = '']) => at)
    .filter((at) => pattern.test(at));
}
const postPaths = (page: Page) => pathsLike(page, /^\/blog\/./);
const hasAbout = async (page: Page) => (await pathsLike(page, /^\/about$/)).length > 0;

/** The first post with a list of its sections, or a skipped test. */
async function openLongPost(page: Page): Promise<string> {
  for (const at of await postPaths(page)) {
    await page.goto(at);
    if ((await page.locator('.site-sections').count()) > 0) return at;
  }
  test.skip(true, 'no post on this site has three sections');
  return '';
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of [360, 768, 1280]) {
    test(`the blog, its posts and About hold together at ${width}px, ${theme}`, async ({ browser }) => {
      test.setTimeout(110_000);
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      const page = await context.newPage();
      const missing: string[] = [];
      page.on('response', (response) => {
        if (response.status() >= 400) missing.push(response.url());
      });
      const posts = (await postPaths(page)).slice(0, 8);
      for (const at of ['/blog', ...posts, ...((await hasAbout(page)) ? ['/about'] : [])]) {
        await page.goto(at, { waitUntil: 'networkidle' });
        const over = await page.evaluate(() => {
          const edge = document.documentElement.clientWidth;
          return [...document.querySelectorAll<HTMLElement>('main *')]
            .filter((el) => !el.closest('.sr-only, pre, .site-table') && el.getClientRects().length > 0)
            .filter((el) => el.getBoundingClientRect().right > edge + 0.5)
            .map((el) => el.outerHTML.slice(0, 100));
        });
        expect.soft(over, at).toEqual([]);
        expect.soft(await serious(page), at).toEqual([]);
        const empty = await page.locator('main :is(h1,h2,h3,ul,ol,section,blockquote)').evaluateAll((all) =>
          all.filter((el) => !el.textContent.trim() && !el.querySelector('img')).map((el) => el.outerHTML.slice(0, 100)),
        );
        expect.soft(empty, at).toEqual([]);
        await expect.soft(page.locator('h1'), at).toHaveCount(1);
        const twice = await page.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id);
          return ids.filter((id, i) => ids.indexOf(id) !== i);
        });
        expect.soft(twice, at).toEqual([]);
      }
      expect(missing).toEqual([]);
      await context.close();
    });
  }
}

test('a topic’s button shows its posts, by keyboard too, and the menu brings them all back', async ({ page }) => {
  await page.goto('/blog');
  const buttons = page.getByRole('group', { name: 'Show posts by topic' }).getByRole('button');
  test.skip((await buttons.count()) === 0, 'this site has posts about one topic at most');
  const posts = page.locator('.site-latest-post, .site-post-row');
  const all = await posts.count();

  await buttons.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('main [aria-live]')).toHaveText(/^Showing \d+ posts? about /);
  const shown = await posts.count();
  expect(shown).toBeLessThan(all);
  await expect(page.locator('.site-latest-post')).toHaveCount(1);

  // The address opens the same posts, and the page's own link doesn't.
  await page.reload();
  await expect(posts).toHaveCount(shown);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Blog' }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(posts).toHaveCount(all);
});

test('a post’s topic leads to the posts about it', async ({ page }) => {
  await page.goto('/blog');
  test.skip((await page.getByRole('group', { name: 'Show posts by topic' }).count()) === 0, 'nothing to choose between');
  for (const at of await postPaths(page)) {
    await page.goto(at);
    const topic = page.getByRole('list', { name: 'Topics' }).getByRole('link').first();
    if ((await topic.count()) === 0) continue;
    const name = await topic.innerText();
    await topic.click();
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    return;
  }
});

test('a post opens wherever its card or row is pressed', async ({ page }) => {
  await page.goto('/blog');
  const boxes = page.locator('.site-latest-post, .site-post-row');
  const count = await boxes.count();
  test.skip(count === 0, 'this site has no posts');
  for (const i of new Set([0, count - 1])) {
    await page.goto('/blog');
    const href = await boxes.nth(i).getByRole('heading').getByRole('link').getAttribute('href');
    const box = await boxes.nth(i).boundingBox();
    await boxes.nth(i).click({ position: { x: (box?.width ?? 20) - 8, y: (box?.height ?? 20) - 8 } });
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  }
});

test('every link in a post’s list of sections reaches its heading, and the one being read is marked', async ({ page }) => {
  await openLongPost(page);
  const links = page.locator('.site-sections a');
  await expect(page.locator('.site-sections-closed')).toBeHidden();
  const count = await links.count();
  for (let i = 0; i < count; i++) {
    await links.nth(i).click();
    const id = decodeURIComponent(((await links.nth(i).getAttribute('href')) ?? '').slice(1));
    const heading = page.locator(`[id="${id}"]`);
    await expect(heading).toHaveText(await links.nth(i).innerText());
    await expect(heading).toBeInViewport();
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await expect(page.locator('.site-sections [aria-current]')).toHaveCount(0);
  await links.nth(1).click();
  await expect(page.locator('.site-sections [aria-current]')).toHaveCount(1);
  await expect(links.nth(1)).toHaveAttribute('aria-current', 'true');
});

test('on a phone, and without JavaScript, everything is there', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/blog');
  await expect(page.locator('main').getByRole('button')).toHaveCount(0);
  await expect(page.locator('.site-latest-post, .site-post-row')).toHaveCount((await postPaths(page)).length);
  if (await hasAbout(page)) {
    await page.goto('/about');
    for (const section of await page.locator('main section').all()) await expect(section).toBeVisible();
  }
  await openLongPost(page);
  const closed = page.locator('.site-sections-closed');
  await expect(page.locator('.site-sections')).toBeHidden();
  await expect(closed.getByRole('link').first()).toBeHidden();
  await closed.locator('summary').click();
  await expect(closed.getByRole('link').first()).toBeVisible();
  await context.close();
});

test('About is linked from the menu and the footer, or from nowhere', async ({ page }) => {
  await page.goto('/blog');
  const links = page.locator('a[href^="/about"]');
  if (!(await hasAbout(page))) {
    await expect(links).toHaveCount(0);
    expect((await page.request.get('/about')).status()).toBe(404);
    return;
  }
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about$/);
  const founder = page.getByRole('contentinfo').getByRole('link', { name: 'About the founder' });
  await expect(founder).toHaveCount(await page.locator('#founder').count());
  if ((await founder.count()) > 0) {
    await founder.click();
    await expect(page.locator('#founder')).toBeInViewport();
  }
});
