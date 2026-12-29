# Research: The Homepage, with Project Colors

## 1. A color is a region, like a theme

`g2k-ground` redefines `--ink`, `--line`, `--focus` and the rest from three variables, the way `data-theme` does. Buttons, tags and focus rings inside it are right without a second version of each. The alternative, a `color` prop on every part, would have touched all of them.

## 2. The menu's logo follows without knowing about projects

The band writes `--pick` and `--pick-ink` on `:root` in a small `<style>` of its own. The logo uses them when they are there and the theme's ink when they aren't. The style is in the page's HTML, so the color is right from the first paint, and it goes with the band when the visitor leaves the homepage.

## 3. Stacked, so nothing jumps

Every heading and every panel is laid out in the same grid cell, and only one is visible. The band is therefore as tall as its tallest tab at every width, with no measuring. On a phone, panels collapse to their own height once the band can't move by itself again.

## 4. Links first, tabs second

The tabs are links to the projects' pages in the HTML, and become tabs when the script runs. Without JavaScript they still lead somewhere. What's next has no page, so its link goes to its words, printed below the band in a `<noscript>`.

## 5. Copies, not exceptions

Artwork is private by three guards (spec 013). Rather than open one for published projects, the export still deletes every original and then writes copies under `/artwork/`, from published homepage projects only, and only those the page mentions. A screenshot is made 720 and 1440 pixels wide, without loss up to 300 KB. A copy keeps the original's file name, because the check before each update can't recognize a resized picture by its contents.

If a project is taken down while a build runs, the page may name a file that no published project has now. That stops the build, and the update that the take-down starts is right.

## 6. Found while building

- With the mockup's styles, a phrase of 23 characters is cut off at the edge of a 360-pixel phone. It wraps here.
- Payload's draft reads need `draft: true` and no `_status` filter. The homepage switch is therefore filtered after reading, in one function used for both the page and its preview.
- The check before each update compares pictures by their bytes. If a draft uses a logo identical to a published project's but uploaded separately, the update stops, and says so. Using the same upload for both avoids it.
- The homepage's own files grew by 8 KB of script and 7 KB of styles before compression, and its HTML shrank.
