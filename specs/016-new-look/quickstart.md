# Quickstart: The New Look and Shared Parts

All commands run from `apps/site-shell/`, against a copy of the content, never the live database.

## Look at it

```bash
npm run build:static          # with DATABASE_URI pointing at a scratch copy
npx --yes serve out -l 4016
```

Open <http://localhost:4016>. The button at the end of the menu switches the theme.

## Check every page

With the site still being served:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:4016 npx playwright test tests/e2e --project=chromium
```

It opens every page in the sitemap, and one that doesn't exist, at 360, 768 and 1280 pixels in both themes. It fails if anything runs off the side, a heading level is skipped, axe finds a serious problem, the fonts pass 200 KB, or a page asks another site for anything. It also tries the theme button, the phone menu by keyboard, a browser without JavaScript, and the height of everything that can be pressed.

`PLAYWRIGHT_CHROMIUM=/path/to/chromium` uses a browser that is already installed.

## Compare with today's site

Build the export from `main` with the same content, and compare each page's words, images and links between `<main>` and `</main>`. Only the homepage's opening may differ, and the words "No image" on a post without one. Titles, descriptions, the sitemap and the feed are identical. The default sharing picture is new.

## Check the CMS

Start the server build, sign in, and open the dashboard and a project. They look as they did. Preview a draft: it has the new look, and its section is marked in the menu.

## Bring `main` in

Until launch, fixes go to `main` and are merged into `redesign` at least once per spec:

```bash
git switch redesign && git merge main
```

Never tag a CMS release from `redesign`.
