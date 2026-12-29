# Research: The New Look and Shared Parts

## 1. Tokens, and Tailwind on top of them

**Decision**: Colors are CSS variables in one file. Tailwind's palette is replaced by them, not extended.

**Rationale**: With the palette gone, a class like `text-gray-600` builds to nothing, so a stray color shows up at once. A test also searches the code for colors, gradients and names from the old look.

**The design system's class names** (`g2k-btn`, `g2k-badge`) were also today's, with other meanings. Nothing old is kept beside the new, so they can't be confused.

## 2. The theme

**Decision**: `data-theme` on `<html>`, set by next-themes before the first paint. The device decides until the visitor presses the button, which stores light or dark.

**One attribute does three jobs.** It switches the tokens. It picks which face of the theme button shows, so the button is right before React starts. And it tells the styles that JavaScript is running: without it, both buttons stay hidden and the phone menu keeps its links in the bar.

**A visitor's earlier choice** from today's site is kept under the same name, so it still counts.

## 3. Fonts

**Decision**: The design system's own files, loaded with `next/font/local`.

**Rationale**: It measures each font against a system one, so text doesn't move when the real font arrives, and building the site no longer needs Google. The CMS screens still fetch theirs at build time. A page loads 113 KB. The italic is another 51 KB and only loads where there are italics, which is why it has its own family name.

## 4. "Not found"

**What was found**: With one root layout for the site and one for the CMS, Next.js can't tell which an unknown address belongs to, and shows its own plain page. That is what `404.html` has been until now, not the site's page.

**Decision**: `app/global-not-found.tsx`, which needs the `globalNotFound` switch in `next.config.mjs`. Next.js still calls the switch experimental, so check this page when Next.js is updated. Amplify's answer to an unknown address is spec 020's.

## 5. Diagrams

**Decision**: A post's diagram keeps the accent it was saved with. Teal stays teal; brass, copper and coral become copper. No post has to be edited, and the CMS keeps its list.

**The two project drawings** keep their words and shape, and scroll inside their own box on a phone.

## 6. Project colors

**What was found**: Project pages colored their headings, links and tags with one of four old colors, chosen by the project's address in the code.

**Decision**: They use ink and teal until spec 018, which brings the ten project colors from the CMS.

## 7. What was removed

The old theme, the robot picture, the custom cursor and the looping animations. So were components that no page used and that only existed in the old colors: the shop's, the MDX-era post renderer and its playlist embed, and a few leftovers. The CMS's `playlistEmbed` block already drew nothing, and still does.

**Left for later**: ten packages that nothing imports now. Removing them reorders most of `package-lock.json`, which would bury this change.

## 8. Browser checks

**Decision**: `tests/e2e/look.spec.ts` runs by hand on a finished static site. It isn't part of the automatic checks.

**Rationale**: The pages need the CMS's content, and the automatic checks have no database. The parts that need no content (contrast, stray colors, menu, badges) are unit tests and do run on every pull request.

axe comes with `eslint-config-next`, so there is no new package.

## 9. Known limits

- Project banners and post covers still show robots. They are content, and stay until they are changed in the CMS.
- "The Gang of Four" and its card labels stay until spec 017 replaces the homepage.
- The CMS and the site share one tab icon, so the CMS's changes too. The old one was the framework's default.
- The status badge and breadcrumb are built and tested, but no page shows them before spec 018.
