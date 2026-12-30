# Contract: Shared Parts

What specs 017 to 019 can rely on. Each part is in `apps/site-shell/components/ui/` unless noted. Use the component, not its class.

| Part | Component | Promises |
|---|---|---|
| Page frame | `site/SiteDocument` | Fonts, theme, skip link, menu, one `<main>`, footer. A page never adds its own `<main>` |
| Page width | `g2k-container` | 1200px at most, with the page margin on both sides |
| Heading | `SectionHeading` | Eyebrow, title and lead. The page's own title is `as="h1"` |
| Button and link | `ButtonLink` | Primary, secondary, quiet. A link that leaves the site opens a new tab, has the arrow, and says so |
| Outgoing arrow | `ExternalMark` | For links that aren't buttons. `leavesSite()` in `lib/links.ts` decides |
| Status badge | `LifecycleBadge` | Five words, each with its own shape. Nothing at all when there is no status |
| Large link with an arrow | `ArrowLink` | Added by spec 017 in the band, shared since spec 018 |
| Filter buttons | `FilterButtons` | Added by spec 018 for families, shared since spec 019. Hidden without JavaScript |
| A project's name in a list | `projects/ProjectMarks` | Added by spec 019. A square of its color, and a link |
| Picture | `CoverImage` | The CMS's sizes and its blurred stand-in |
| Breadcrumb | `Breadcrumb` | The last item is the page itself, and is marked |
| Code and terminal | `CodeBlock` | Dark in both themes. Keeps every space, and scrolls inside itself |
| Rich text | `RichText` | Everything the CMS's editor can write. Never an h1. Every heading has an address since spec 019 |
| Diagram | `Diagram`, `DiagramNode`, `DiagramEdge`, `FlowDiagram` | Scrolls inside itself. Needs a label |
| Project color | `g2k-ground` with `groundStyle()` | Added by spec 017. See its contract |
| "Not found" | `Notice` | One h1, a sentence, and where to go |

## Rules that must stay true

1. A color outside `app/styles/tokens.css` and `lib/design/project-palette.ts` is a bug.
2. A new pair of text and background is added to `tests/unit/design-tokens.test.ts`.
3. The menu is in `lib/navigation.ts` and the footer's lists are in `lib/site-shell.ts`. Since spec 019 both show About only while it is published.
4. `404.html` and every page built later pass `tests/e2e/look.spec.ts`.
