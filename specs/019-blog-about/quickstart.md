# Quickstart: The Blog, Posts and About

All commands run from `apps/site-shell/`, against a copy of the content, never the live database.

## Look at it

In the copy's CMS, give a few posts topics and projects, and fill in and publish About with an invented founder. Then:

```bash
npm run build:static          # with DATABASE_URI pointing at the copy
npx --yes serve out -l 4016
```

## Check it

With the site still being served:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:4016 npx playwright test tests/e2e --project=chromium
```

`blog.spec.ts` opens the blog, its posts and About at 360, 768 and 1280 pixels in both themes. It fails if anything runs off the side, a section is empty, two things share an address, a file is missing or axe finds a serious problem. It also tries the topic buttons by keyboard, a topic's address, every link in a list of sections, a press at the edge of a card and a row, and a browser without JavaScript. Run it with none, one, two, six and thirty posts, and with About full, with only a headline, and unpublished.

## Check that a draft stays hidden

Save a draft post, link a draft project to a published post, and save a change to About without publishing it. After `build:static`, nothing in `out/` has their words:

```bash
grep -ril "its words" out
```

## Check that About comes and goes

Publish About, update the site, and find it in the menu, the footer, the sitemap and at the end of a post. Unpublish it and update again: `out/about.html` is gone, and nothing in `out/` links to it.
