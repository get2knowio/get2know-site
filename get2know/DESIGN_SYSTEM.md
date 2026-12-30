# get2know.io design system

What the public site is built from since spec 016. The colors, type and parts come from the
get2know.io design system; this page says where each one lives in the code, and the rules that
aren't obvious from it. The CMS's own screens have a separate style, in `app/(payload)/custom.scss`.

All paths are under `apps/site-shell/`.

## Where things are

| What | Where |
|---|---|
| Colors, spacing, corners, both themes | `app/styles/tokens.css` |
| Type styles, shared parts, page layouts | `app/globals.css` |
| The ten project colors, and how to draw on one | `lib/design/project-palette.ts` |
| Fonts and their licenses | `app/fonts/` |
| Shared parts | `components/ui/` |
| Menu, theme button, footer | `components/site/` |
| The homepage | `components/home/` |

## Rules

- **Colors come from tokens.** Tailwind's own palette is turned off, so `text-gray-600` does nothing.
- **Teal and copper are marks**: links, the line under the current menu item, a badge, a diagram's
  focus. Never the fill of a button. Use `--teal-ink` and `--copper-ink` for words.
- **`--slate` is for marks and arrows**, never for words on `--surface-sunken`, where it is too faint.
- **One primary button** on a page at most. The rest are secondary or quiet.
- **No gradients, glows or blur.** One thing moves by itself, the homepage's band, and it has a pause
  button and stands still for anyone who asked for less motion.
- **A project's color** comes from its CMS entry. Put `groundStyle(groundOf(project.color))` and the class
  `g2k-ground` on an element, and every shared part inside is drawn on that color, the same in both
  themes. Never tie a color to a project's name in the code.
- **A project named among other things**, in a list of posts or on About, gets `ProjectMarks`: a small square of
  its color and a link. The page around it stays in the studio's colors, so a colored page means a project.
- **Every color pair in use** is listed in `tests/unit/design-tokens.test.ts`. Add a new pair there.
- **Headings are Manrope, text is Inter, code and small labels are JetBrains Mono.** Set size with a
  type class (`display-lg`, `body-sm`, `meta`…), next to the part's own class.
- **Code blocks are dark in both themes.** `data-theme="dark"` on any element switches that region.
- **Links that leave the site** use `ButtonLink` or `ExternalMark`, which add the arrow and tell a
  screen reader.
- **A project's status badge** comes from `lifecycle` and nothing else. With none, there is no badge.
  On a project's color it is an outline.
- **A whole card or row that can be pressed** has one link, on its name, with the class `site-stretch`.
- **The "get2know" lettering on several colors in one page** is drawn once with `LogoWordsShape` and used
  with `LogoWordsOnGround`. A single heading uses `LogoWords`.

## Names

`g2k-` is a shared part, `site-` is one page's layout. A shared part has one component in
`components/ui/`; use the component, not the class.
