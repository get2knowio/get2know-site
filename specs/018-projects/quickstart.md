# Quickstart: The Projects List and Project Pages, in Color

All commands run from `apps/site-shell/`, against a copy of the content, never the live database.

## Look at it

In the copy's CMS, publish invented projects in two or three families. Turn "Show on the homepage" on for some, archive one, and fill in every page section of one. Then:

```bash
npm run build:static          # with DATABASE_URI pointing at the copy
npx --yes serve out -l 4016
```

## Check it

With the site still being served:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:4016 npx playwright test tests/e2e --project=chromium
```

`projects.spec.ts` opens the list and every project's page at 360, 768 and 1280 pixels in both themes. It fails if anything runs off the side or out of its box, an element is empty, a file is missing, axe finds a serious problem, or the logo's 2 isn't the band's color. It also tries the filter by keyboard, a press at the edge of a card and a row, the path back to a family, and a browser without JavaScript. Run it with none, one, two, five and eight.

## Check that a draft stays hidden

Make a draft the related project of a published one, and next after it in the order. After `build:static`, nothing in `out/` has its name, phrase or note:

```bash
grep -ril "its name" out
```

## Check a project that leaves

Publish a project, then unpublish it. After `build:static`, `withdrawn` in `.site-update-report.json` has its address, and doesn't have the address of a draft that was never published. `tests/unit/amplify-rules.test.ts` covers the rules made from it.

## Check without GitHub

Give a project a repository that doesn't exist. The build finishes, the page has no release or license, and the dashboard names the project after the next update.
