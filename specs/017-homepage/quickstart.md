# Quickstart: The Homepage, with Project Colors

All commands run from `apps/site-shell/`, against a copy of the content, never the live database.

## Look at it

In the copy's CMS, publish a few invented projects with "Show on the homepage" on, each with a family, a phrase and a color. Then:

```bash
npm run build:static          # with DATABASE_URI pointing at the copy
npx --yes serve out -l 4016
```

Until real projects have the switch on, today's content shows only What's next.

## Check it

With the site still being served:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:4016 npx playwright test tests/e2e --project=chromium
```

`homepage.spec.ts` picks every tab at 360, 768 and 1280 pixels in both themes, and fails if anything is cut off, a row is uneven, axe finds a serious problem, or the logo's color differs from the band's. It also waits through the motion, the pause button, a request for less motion and a browser without JavaScript. It skips itself on a site with no homepage projects. Run it with one, two, five and eight.

## Check that a draft stays hidden

Add one more project with the switch on, a logo and a screenshot, and leave it a draft. After `build:static`, nothing in `out/` has its name, phrase or file names:

```bash
grep -ril "its name" out; find out/artwork
```

## Preview

Start the server build and sign in. On the draft, "Preview the homepage" is under "Show on the homepage". On What's next, use the Preview button. Signed out, both addresses lead to the sign-in page.
