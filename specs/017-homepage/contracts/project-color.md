# Contract: Project Color

What spec 018 can rely on for the Projects list and project pages.

```tsx
import { groundOf, groundStyle } from '@/lib/design/project-palette';

<section className="g2k-ground" style={groundStyle(groundOf(project.color))}>
```

| Promise | |
|---|---|
| Inside it | Every token-based part is drawn on the color: text, soft text, lines, links, focus rings, the logo's lettering |
| Both themes | The same colors. A thin border appears in the dark theme |
| No color | The studio's ink with paper text |
| Contrast | Text and soft text are at least 4.5:1 on all ten and on the ink. `tests/unit/project-palette.test.ts` computes them |
| A code block inside | Keeps its own dark look |

## Artwork

`publicLogo` and `publicScreenshot` in `lib/cms/public-artwork.ts` give an image's address, sizes and description, and the copies it needs. `publishArtwork` looks at the homepage only today. Spec 018 has to pass it the project pages' HTML and copies too.

## Rules that must stay true

1. No project's name is tied to a color, or written in the homepage's code.
2. Artwork reaches the site only through `publishArtwork`, from published projects.
3. A new address for artwork is added to `filePattern` in `lib/site-update/check.ts`.
4. Only What's next uses the studio's ink as a band, so a color always means a project.
