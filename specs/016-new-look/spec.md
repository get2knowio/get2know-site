# Feature Specification: The New Look and Shared Parts

**Feature Branch**: `016-new-look`
**Created**: 2026-12-29
**Status**: Built, waiting on the `redesign` branch until launch
**Input**: User description: "Write the new look spec". Step 4 of the redesign build plan: new colors, fonts, menu, footer, status badges, and light and dark themes, without the robots, the custom cursor and the old fonts.

## Overview

This feature gives every page of today's site the redesign's frame and style, with today's content still in it. The new homepage, project pages, and blog and About layouts come later (specs 017 to 019) and are built from the parts made here.

**Visitors see no change yet.** The work waits on its own branch until the redesign launches (spec 020), so no CMS release can put a half-finished design on the live site.

The design comes from the get2know.io design system and the homepage mockups. Where the two differ, the later mockups win, and the design system is corrected to match.

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool), and pictures, tests and commits for it must do the same for any project that isn't on today's site.

## Clarifications

### Session 2026-12-29

- Q: Where does the work wait until launch? (was O-1) → A: On a `redesign` branch that specs 016 to 019 are merged into. (FR-001)
- Q: "Blog" or "Journal"? (was O-2) → A: Blog, as in the later mockups and today's site. (FR-010)
- Q: What about links with nowhere to go yet? (was O-3) → A: About is left out until its page exists (spec 019). Contact is left out, because LinkedIn is already listed beside it. (FR-010, FR-013)
- Q: Where does GitHub lead? (was O-4) → A: To the `get2knowio` organization, which lists every public repository there. (FR-010, FR-013)
- Q: Where is the theme changed? → A: With a button at the end of the menu bar. (FR-008, FR-012)

### Session 2026-12-30

- Q: Where can the owner try the new design with drafts before launch? → A: In the CMS itself, released from the redesign branch, with updates to the live site switched off. (FR-003)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every page in the new look (Priority: P1)

As a visitor, I see one calm, readable design on every page, on any screen.

**Why this priority**: The other redesign steps are built on it.

**Independent Test**: Build the site from today's content. Open all 14 pages at 360, 768 and 1280 pixels wide, and compare their text, images and addresses with today's.

**Acceptance Scenarios**:

1. **Given** any page, **When** it opens, **Then** it has the new menu, footer, colors and fonts, and no robot, custom cursor or old font.
2. **Given** a phone 360 pixels wide, **When** any page opens, **Then** nothing runs off the side, and wide code, tables and diagrams scroll inside their own box.
3. **Given** a published post, **When** it opens, **Then** its text, images, code and diagrams are all there, and its diagrams use the new colors in both themes.
4. **Given** an address that doesn't exist, **When** it opens, **Then** a "not found" page in the new look links to Projects and the blog.

---

### User Story 2 - Light and dark (Priority: P1)

As a visitor, I get the theme my device uses, and I can change it.

**Why this priority**: Colors touch every part, so both themes have to be built together.

**Independent Test**: Open a page with the device set to light, then dark. Switch the theme on the page, reload, and move to another page.

**Acceptance Scenarios**:

1. **Given** a first visit, **When** a page opens, **Then** it uses the device's theme, or light when the device doesn't say.
2. **Given** a visitor who picks a theme, **When** they reload or open another page, **Then** their choice stays, with no flash of the other theme.
3. **Given** a visitor who never picked one, **When** their device changes theme, **Then** the page follows.

---

### User Story 3 - Find the way around (Priority: P1)

As a visitor, I can reach the main pages from anywhere, with a mouse, a finger, a keyboard or a screen reader.

**Why this priority**: The menu and footer are on every page.

**Independent Test**: On a phone and on a desktop, reach Projects, a post and the homepage from every page, using only a keyboard.

**Acceptance Scenarios**:

1. **Given** a wide screen, **When** any page opens, the homepage included, **Then** the menu shows at once: the logo, Projects, Blog and GitHub, with a theme button at the end.
2. **Given** a narrow screen, **When** the visitor opens the menu, **Then** the same links are in a panel, and Escape, a second press or following a link closes it.
3. **Given** a page in Projects or the blog, **When** the visitor looks at the menu, **Then** that section is marked, and a screen reader says so.
4. **Given** a keyboard, **When** the visitor presses Tab once, **Then** a link to skip to the content appears, and every later stop shows a clear focus ring.

---

### User Story 4 - Know how mature a project is (Priority: P2)

As a visitor, I see a project's status as one word with its own shape.

**Why this priority**: The status is stored since spec 013, and nothing shows it. Only the badge is built here; the new project pages place it.

**Independent Test**: Show the five badges in both themes, in gray, and with a screen reader.

**Acceptance Scenarios**:

1. **Given** each of the five statuses, **When** its badge shows, **Then** it has the right word, shape and colors, and stays clear without color.
2. **Given** a project with no status, **When** it is shown, **Then** there is no badge and no empty space.

---

### User Story 5 - The live site is left alone (Priority: P1)

As the site owner, I keep publishing and releasing the CMS while the redesign is being built.

**Why this priority**: The CMS builds the public site from its own code. A release with this work in it would change get2know.io.

**Independent Test**: While this work is under way, build the site from `main` and compare it with the live one.

**Acceptance Scenarios**:

1. **Given** this feature is finished, **When** a CMS version is released from `main`, **Then** the public site looks as it does today.
2. **Given** a fix is merged into `main`, **When** the redesign branch is next brought up to date, **Then** it has the fix too.
3. **Given** the CMS runs from the redesign branch, **When** the owner previews a draft, **Then** the preview has the new look, and the CMS's own screens look as they do today.

---

### Edge Cases

- **JavaScript is off**: Pages show in the light theme, and all links work. On a phone the menu's links show without the button, and the theme button is hidden.
- **A font fails to load**: Text shows at once in a similar system font, and the page doesn't jump when the font arrives.
- **The visitor asks for less motion**: Nothing moves, menus included.
- **High contrast or forced colors**: Borders, focus rings and badge shapes still show.
- **A picture inside a post still shows a robot**: Posts keep their own images. Only the site's decoration goes.
- **A post's diagram depends on the old colors**: It is redrawn with the new ones, with the same words.
- **The page is zoomed to 200%**: The menu changes to its phone form, and nothing is cut off.

## Requirements *(mandatory)*

### Functional Requirements

**Keeping it off the live site**

- **FR-001**: Specs 016 to 019 MUST be merged into a branch named `redesign`, not into `main`, until launch. Changes to `main` MUST be brought into it at least once per spec.
- **FR-002**: Every pull request into the redesign branch MUST pass the same automatic checks as one into `main`. A site built from it MUST go through the check for unannounced projects (spec 014).
- **FR-003**: A CMS release made from the redesign branch before launch MUST have updates to the live site switched off, in the image itself. While they are off, publishing, unpublishing, deleting, the dashboard's button, a restart and the deploy script MUST all send nothing, and the dashboard MUST say so. Launch (spec 020) turns them on. *(Changed on 2026-12-30. It first allowed no such release, except for a temporary copy.)*

**Colors and type**

- **FR-004**: The site MUST use the design system's color tokens, in light and dark. No page or component may use a color that isn't a token or one of the ten project colors (spec 013). Syntax colors in code blocks and a post's own images are exempt.
- **FR-005**: Teal and copper MUST be used only as the design system allows: small marks and links, never as a button's fill. The site MUST have no gradients, glows or blurred backgrounds.
- **FR-006**: Headings MUST use Manrope, reading text Inter, and code and small labels JetBrains Mono, in the design system's sizes. The font files MUST be stored in the repository with their licenses and served from the site itself.
- **FR-007**: The old colors, fonts and styles MUST be removed from the public site, not hidden. So MUST the robot artwork and wording that refers to it, the custom cursor and the looping animations.

**Themes**

- **FR-008**: The site MUST follow the visitor's device by default, and MUST offer a button to change the theme. The choice MUST be remembered on that device only.
- **FR-009**: The right theme MUST be in place before the page first shows. The browser's own controls, such as scroll bars, MUST match it.

**Menu**

- **FR-010**: Every page MUST have the same menu: the logo, which leads home, then Projects, Blog and GitHub, in that order. About MUST be added between Blog and GitHub when its page exists. There is no Home item.
- **FR-011**: The menu MUST show from the start on every page, and MUST mark the current section by more than color.
- **FR-012**: Below 720 pixels the links MUST move into a panel that can be opened and closed by touch, mouse and keyboard. The theme button MUST stay in the bar.

**Footer**

- **FR-013**: Every page MUST have the same footer: the line "Building for a world where humans and AI work together.", a Studio list (Projects, Blog), a Connect list (GitHub, LinkedIn) and the logo. About and "About the founder" join the lists when that page exists.
- **FR-014**: The biography and photo in today's footer MUST be kept in the repository for the About page. They leave the footer in this step.

**Shared parts**

- **FR-015**: These parts MUST exist once each, for the later specs to use: page width and spacing, heading, button, link, status badge, card, breadcrumb, code and terminal block, diagram, and "not found" page.
- **FR-016**: The status badge MUST support Active, Preview, Research, Deprecated and Archived, each with its own shape and word. It MUST NOT be derived from the older status field.
- **FR-017**: Links that leave the site MUST carry the outgoing-arrow icon, and a screen reader MUST be told.

**Pages**

- **FR-018**: All of today's pages MUST be restyled with these parts and keep their text, images, order and links. The exceptions are the homepage's opening, the footer and the "not found" page.
- **FR-019**: The homepage MUST open with "Tools for builders. Infra for independence. Apps for everyday life." in place of the robot picture. Its project cards and posts stay until spec 017.
- **FR-020**: Addresses, page titles, descriptions, the sitemap and the RSS feed MUST NOT change.
- **FR-021**: The browser tab icon MUST be the new symbol. The default sharing picture MUST be a PNG of 1200 by 630 pixels in the new look. A post's own sharing picture stays.
- **FR-022**: The CMS's own screens MUST look and work as they do today. Draft previews MUST show the new look.

**Accessibility**

- **FR-023**: Text MUST have a contrast of at least 4.5 to 1, and marks and control borders at least 3 to 1, in both themes.
- **FR-024**: Everything that can be pressed MUST be reachable by keyboard with a visible focus ring, and MUST be at least 44 pixels high on touch screens. Links inside running text are exempt from the height.
- **FR-025**: Each page MUST have one main heading, headings in order, a skip link, and named regions for the menu, content and footer.

### Key Entities

- **Token**: A named color, size or space, with a value for each theme.
- **Theme choice**: Light, dark or the device's own, kept in the visitor's browser and sent nowhere.
- **Status badge**: A project's status, as a word, a shape and a pair of colors.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 14 pages, at 360, 768 and 1280 pixels in both themes, have nothing running off the side and nothing overlapping.
- **SC-002**: An automatic accessibility check finds no serious problem on any page in either theme.
- **SC-003**: Every pair of text and background colors in use reaches the contrast in FR-023, and a test fails if a token change breaks one.
- **SC-004**: The text and images of each post, project page and list are the same before and after, apart from the exceptions in FR-018.
- **SC-005**: Addresses, titles, descriptions, the sitemap and the feed are identical before and after.
- **SC-006**: A search of the finished site finds no robot artwork, custom cursor, old font or old color name.
- **SC-007**: The font files a page loads, together, are under 200 KB, and no page asks another site for a font.
- **SC-008**: A visitor can get from any page to any main page with the keyboard alone.
- **SC-009**: The site built from `main` is unchanged by this feature.

## Assumptions

- **The later mockups win over the design system.** That settles "Blog", and the footer's line, where the design system still has "Still curious. Still learning. Still building."
- **The theme button is an addition.** The design system asks for one, and no mockup shows it. It goes at the end of the menu bar, and it switches between light and dark.
- **The owner reviews from pictures** of every page in both themes, until spec 015 gives the new site a private address.
- **Today's content is the test content.** The invented projects are used only where a part needs more than today's site has.
- **The Projects menu item** leads to the Projects page. Today it leads to a section of the homepage.
- **Implementation context for planning**:
  - Of today's site files, 29 use the old colors or fonts, not counting the CMS screens.
  - The design system's class names overlap with today's (`g2k-btn`, `g2k-badge`), with different meanings. The old ones have to go before the new ones arrive.
  - Today's homepage hides the menu until the visitor scrolls, dark is the default theme, and site fonts are downloaded from Google at each build. All three end here.
  - The CMS screens have their own styles and fonts, and still download theirs at build time.
  - The colors inside the logo's "2" are set only in the homepage mockup. They need a place in the shared styles.
  - The automatic checks run only for pull requests into `main` today, so the redesign branch has to be added first.
  - The browser tests cover the menu and aren't part of the automatic checks today. SC-001 and SC-002 need a browser, so planning has to settle where they run.

## Dependencies

- Specs 013 and 014, which are merged. The live CMS doesn't have to run them for this work.
- The design system's logo, icon and font files, which are ready.
- Nothing from AWS, and no second CMS.
- Specs 017, 018 and 019 build on this one. Spec 015 can be built at the same time.

## Out of Scope

- The new homepage band, project pages, Projects list, blog, post and About layouts (specs 017 to 019).
- Correct "not found" answers from Amplify, moving the domain, and sharing pictures per project (specs 015 and 020).
- New text for posts and projects, project logos and screenshots.
- A new look for the CMS's own screens.

## Constitution Alignment

- **I. Migration & Change Integrity**: Addresses and content are compared before and after, and the live site stays as it is until launch.
- **II. Type Safety & Modern Standards**: One set of tokens and shared parts replaces styles repeated across files.
- **III. Content Preservation & Ownership**: Posts and project text are untouched, and the biography is kept for the About page.
- **IV. Progressive Enhancement**: This step can be deployed and tested by itself at the redesign's own address. It is held back from the live site on purpose, so visitors never see half of a new design.
- **V. Static Publishing & Operations**: Same build, same delivery and the same check for unannounced projects.
