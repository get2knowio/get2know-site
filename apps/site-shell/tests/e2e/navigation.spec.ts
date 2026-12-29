import { expect, test } from '@playwright/test';

const routes = ['/', '/blog', '/projects'] as const;

test.describe('Site shell navigation', () => {
  for (const route of routes) {
    test(`renders persistent shell on ${route}`, async ({ page }) => {
      await page.goto(route);
      const header = page.getByRole('banner');
      const footer = page.getByRole('contentinfo');
      for (const name of ['Projects', 'Blog', /^GitHub/]) {
        await expect(header.getByRole('link', { name })).toBeVisible();
        await expect(footer.getByRole('link', { name })).toBeVisible();
      }
    });
  }

  test('supports route changes via navigation links', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('link', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await page.getByRole('banner').getByRole('link', { name: 'get2know.io, home' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
