import { expect, test } from '@playwright/test';

/**
 * US1 — CMS authoring smoke path (Payload CMS migration, spec 012).
 *
 * The Payload admin UI requires a running server + Postgres database, so the
 * whole suite is skipped unless CMS_BASE_URL points at a live CMS instance.
 * The assertions that CAN run without authentication (the /admin gating) are
 * real; the full authenticated authoring flow is captured as a TODO outline
 * below because it needs seeded credentials and a writable database.
 */

const CMS_BASE_URL = process.env.CMS_BASE_URL;

function cmsUrl(path: string): string {
  return new URL(path, CMS_BASE_URL).toString();
}

test.describe('US1 — CMS authoring', () => {
  test.skip(
    !CMS_BASE_URL,
    'Set CMS_BASE_URL to a running Payload instance to exercise the authoring path.',
  );

  test('/admin gates unauthenticated visitors behind a login', async ({ page }) => {
    // Do not follow into a client-side redirect loop; just observe the landing.
    const response = await page.goto(cmsUrl('/admin'), { waitUntil: 'domcontentloaded' });

    // The server should respond (not 5xx). Payload typically 200s the shell and
    // then redirects to the login route, or issues a 3xx straight to it.
    expect(response, 'expected a response from /admin').toBeTruthy();
    expect(response!.status(), 'admin route should not error').toBeLessThan(500);

    // Unauthenticated users must end up at a login surface: either the URL is a
    // login/create-first-user route, or the page renders a login form.
    const url = page.url();
    const looksLikeLoginUrl = /login|create-first-user|unauthorized|logout/i.test(url);

    const hasLoginForm =
      (await page.locator('input[type="password"]').count()) > 0 ||
      (await page.getByRole('button', { name: /log ?in|sign ?in/i }).count()) > 0;

    expect(
      looksLikeLoginUrl || hasLoginForm,
      `unauthenticated /admin should surface a login (url=${url})`,
    ).toBeTruthy();
  });

  // TODO: Full authenticated authoring flow (requires seeded editor credentials
  // against a disposable/test database). Outline of the acceptance path:
  //
  //   1. Navigate to /admin and log in with a seeded editor account.
  //   2. Create a new Post:
  //        - set title + slug
  //        - upload/select a hero image
  //        - add an Image block to the rich-text body
  //        - add a PlaylistEmbed block to the body
  //   3. Save the post as a DRAFT (do not publish).
  //   4. Open the live Preview for the draft and confirm the hero, Image block,
  //      and PlaylistEmbed all render.
  //   5. Visit the PUBLISHED site (E2E_BASE_URL) at the post's slug and confirm
  //      the draft is NOT present (draft content must not leak to production).
  //   6. Publish the post, re-generate the static site, and confirm it now
  //      appears at its slug with the hero + blocks intact.
});
