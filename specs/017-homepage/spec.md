# Feature Specification: The Homepage, with Project Colors

**Feature Branch**: `017-homepage`
**Created**: 2026-12-29
**Status**: Built, waiting on the `redesign` branch until launch
**Input**: User description: "Write the homepage spec". Step 5 of the redesign build plan: the "get 2 know your…" band made from published projects, each in its own color, with What's next always last, then the blog list.

## Overview

The homepage gets the redesign's centerpiece: a band with one tab for each project the owner puts there. Picking a tab fills the whole band with that project's color and finishes the sentence "get 2 know your…" with its words. The last tab is always What's next. The four newest posts follow.

Every word, picture and color in the band comes from the CMS. Announcing a project is enough to put it there, and no project's name is written in the code.

**Visitors see no change yet.** Like spec 016, this waits on the `redesign` branch until launch (spec 020).

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool), and pictures, tests and commits for it must do the same for any project that isn't on today's site.

## Clarifications

### Session 2026-12-26

- Q: What does the homepage show when only one project is announced? → A: The project tabs always end with one more tab, headed "get 2 know what's next."
- Q: How does a project get onto the homepage? → A: The owner publishes it in the CMS, with its homepage switch on.

### Session 2026-12-29

- Q: Do project colors matter in this step? → A: Yes. They are a firm requirement here (FR-006 to FR-012) and in spec 018, which brings them to the Projects list and project pages.
- Q: Which colors are assigned? → A: Plum to Remo and Sky to Deacon. The other colors stay free for later projects. (FR-012)
- Q: Does the band move by itself? → A: Yes, as in the mockup, with a pause button, and it stops for good once the visitor picks a tab. (FR-017 to FR-020)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what the studio makes (Priority: P1)

As a visitor, I see the studio's projects one at a time, each in its own color, and I can open the one that interests me.

**Why this priority**: It is what the homepage is for, and where project colors first show.

**Independent Test**: Publish Lantern (Coral) and Tidepool (Mint) with their homepage switches on. Open the homepage and pick each tab.

**Acceptance Scenarios**:

1. **Given** Lantern is first in order, **When** the homepage opens, **Then** the band is Coral, its heading reads "get 2 know your workshop.", and Lantern's tab is marked.
2. **Given** the visitor picks Tidepool, **When** the band changes, **Then** its background, heading, tabs, link and picture frame all take Tidepool's colors. So does the "2" in the menu's logo and in the blog heading.
3. **Given** any project tab, **When** the visitor follows its link, **Then** that project's page opens.
4. **Given** the dark theme, **When** the visitor picks a tab, **Then** the project has the same color as in the light theme.

---

### User Story 2 - Announce a project from the CMS (Priority: P1)

As the site owner, I publish a project and it has its homepage tab, with no change to the code.

**Why this priority**: Projects are announced one at a time, so the page has to grow by itself.

**Independent Test**: Start with no homepage projects. Publish one, two, five and eight invented ones, and look at the page each time. Then unpublish one.

**Acceptance Scenarios**:

1. **Given** one published homepage project, **When** the site updates, **Then** the band has two tabs: the project and What's next.
2. **Given** a new project is published with its switch on, **When** the site updates, **Then** its tab is in its place by order number, before What's next.
3. **Given** a homepage project is unpublished or its switch is turned off, **When** the site updates, **Then** its tab, picture and logo are gone from the page.
4. **Given** a draft marked for the homepage, **When** the site updates, **Then** nothing about it is on the page or in the finished files, its color and phrase included.

---

### User Story 3 - Use the band in any way (Priority: P1)

As a visitor, I can use the band with a mouse, a finger, a keyboard or a screen reader, and stop it if it moves.

**Why this priority**: A band that moves and changes color shuts people out unless it is built for them from the start.

**Independent Test**: Go through every tab with the keyboard alone, then with a screen reader. Repeat with the device asking for less motion, and with JavaScript off.

**Acceptance Scenarios**:

1. **Given** the keyboard is on a tab, **When** the visitor presses the arrow keys, Home or End, **Then** the selection moves, and Tab goes on to that project's link.
2. **Given** the band is moving, **When** the visitor presses pause, **Then** it stops, and the button offers to start it again.
3. **Given** the visitor picks a tab, **When** they stay on the page, **Then** the band no longer moves by itself.
4. **Given** the device asks for less motion, **When** the page opens, **Then** nothing moves or types, there is no pause button, and colors change at once.
5. **Given** a screen reader, **When** the band moves by itself, **Then** nothing is read out. **When** the visitor picks a tab, **Then** the whole heading is read as a sentence, never letter by letter.

---

### User Story 4 - Read the latest posts (Priority: P2)

As a visitor, I see the newest posts and can open one or go to the blog.

**Why this priority**: Today's homepage has them already. This gives them the new layout.

**Independent Test**: Compare the list with the blog page, then link a post to a published project and to a draft one.

**Acceptance Scenarios**:

1. **Given** the published posts, **When** the homepage opens, **Then** the four newest are listed, newest first and largest, each with its date, title and summary.
2. **Given** a post linked to a published project, **When** it is listed, **Then** the project's name is beside the date. A draft project's name is not.

---

### User Story 5 - See it before anyone else does (Priority: P2)

As the site owner, I preview the homepage with my drafts in it before I announce a project.

**Why this priority**: Phrase, color and picture have to be judged together, and today's preview shows only a project's own page.

**Independent Test**: Signed in, preview the homepage with Lantern as a draft. Open the same address in a browser that isn't signed in.

**Acceptance Scenarios**:

1. **Given** a draft marked for the homepage, **When** the owner previews the homepage from it, **Then** the band opens on its tab, among the other homepage projects, and every draft tab is marked as a draft.
2. **Given** a draft change to What's next, **When** the owner previews it, **Then** the last tab shows it.
3. **Given** someone who isn't signed in, **When** they open that address, **Then** they learn nothing about the drafts.

---

### Edge Cases

- **No homepage projects**: The band shows What's next by itself, with no tabs and no motion.
- **More tabs than fit in a row**: They wrap onto more rows. None is cut off, hidden or scrolled sideways.
- **What's next is unpublished**: The tab keeps the starting words from spec 013, because the band always ends with it.
- **A phrase near the limit of 24 characters on a phone**: It wraps onto another line. With the mockup's styles, a phrase of 23 characters is cut off at the edge of a 360-pixel phone.
- **Two projects share a color**: Allowed. The name and the marked tab tell them apart.
- **Two projects share an order number, or have none**: Those without a number come after the others, and ties are in order of name.
- **No main picture**: The text takes the full width, with no empty frame.
- **A logo that is hard to see on its color**: The logo is shown as uploaded, so the preview is where the owner notices. Without a logo, the name is set in type.
- **A project's color is missing**: The CMS doesn't publish a homepage project without one. If it happens anyway, the band uses the studio's ink.
- **What's next has no link**: The line shows by itself.
- **JavaScript is off**: The band shows the first project, and the other tabs are links to their projects' pages.
- **Forced colors or printing**: The marked tab is clear without its background, and every heading and link is readable.
- **The page is in a background tab**: The band doesn't move until the visitor comes back.

## Requirements *(mandatory)*

### Functional Requirements

**The page**

- **FR-001**: The homepage MUST have, in this order: the opening from spec 016, the project band, and the latest posts. Today's "Gang of Four", "From the Workbench" and "Notes from the Field" sections MUST be removed, and so MUST the project names, words and tags written in the code for them.
- **FR-002**: The band MUST have one tab for each published project with its homepage switch on, in the CMS's order, then What's next. What's next MUST always be last and can't be turned off.
- **FR-003**: Each project tab MUST show the project's name and family. When it is picked, the band MUST show the heading "get 2 know your", the project's phrase and a full stop; the project's summary; a link to its page, carrying its logo, or its name when it has no logo; and its main picture.
- **FR-004**: In the heading, "get 2 know" MUST be the studio's lettering with the "2" in its square, and the phrase MUST be underlined, as in the mockup. A screen reader MUST read "get to know your workshop."
- **FR-005**: The What's next tab MUST show the headline, line and link from its CMS item. When the headline starts with "get 2 know", those words MUST be set in the studio's lettering.

**Project colors**

- **FR-006**: The picked project's color MUST fill the whole band. The color name comes from the project's CMS entry, and its value from the one palette in the code (spec 013). No project's name may be tied to a color in the code.
- **FR-007**: All text, lines, marks and focus rings in the band MUST use the palette's text color for that background: ink on Sunflower, Sky, Coral, Lilac and Mint, and paper on Emerald, Navy, Plum, Indigo and Brick. The marked tab MUST be the reverse: the text color as its background, and the project's color as its text.
- **FR-008**: The palette MUST gain a softer text color for each of the ten, for family names and other small text. Every one MUST reach 4.5 to 1 on its background.
- **FR-009**: The "2" in the menu's logo and in the blog heading MUST take the picked project's colors while the visitor is on the homepage. On other pages, and in the footer, the logo stays in the studio's own colors.
- **FR-010**: A project's color MUST be the same in the light and dark themes. What's next MUST use the studio's ink with paper text in both, so a project color always means a project. In the dark theme, every band MUST have a thin border, because the darkest ones are close to the page's background.
- **FR-011**: Color MUST NOT be the only sign of which project is picked. The marked tab, its name and the heading MUST say it too.
- **FR-012**: The colors MUST be in one shared part that spec 018 uses unchanged for the Projects list and project pages. Remo is Plum and Deacon is Sky. They are entered in the CMS, not in the code.

**Layout**

- **FR-013**: The band MUST look right with one, two, five and eight projects at 360, 768 and 1280 pixels: no text cut off, nothing overlapping, and tabs in one row of equal height where they fit and more rows where they don't.
- **FR-014**: The band's height MUST NOT change when it moves by itself, so the page below doesn't jump. On a phone it may change when the visitor picks a tab.
- **FR-015**: The band MUST show the project's main picture as the CMS says: a screenshot with its description, a terminal example as real text in the shared code block, or nothing. The published files MUST contain the logos and screenshots of published homepage projects only, in the sizes the page uses, and still sharp.
- **FR-016**: When a published project has no homepage tab, a quiet "See all projects" link to the Projects page MUST show below the band.

**Motion**

- **FR-017**: The band MUST move to the next tab every 7 seconds, wiping the phrase and typing the next one. It MUST start still, on the first project.
- **FR-018**: It MUST hold while a mouse is over it or the keyboard is in it, and stop for the rest of the visit to that page once the visitor picks a tab. A pause button MUST be in the band whenever it can move, for people who have neither.
- **FR-019**: For visitors who ask for less motion, nothing in the band may move, type or fade.
- **FR-020**: Motion MUST NOT move the page, the focus or the reading position, and MUST NOT be announced by a screen reader.

**Latest posts**

- **FR-021**: The four newest posts MUST be listed under the mockup's heading, "We're up 2 know good, read all about it.", with a "Browse the blog" link. Each has its date, title and summary, and the newest has the largest title. Post pictures leave the homepage and stay in the blog.
- **FR-022**: A post's linked projects MUST be named beside its date when they are published, up to two, and MUST be left out of the page's data when they aren't.

**In the CMS**

- **FR-023**: The owner MUST be able to preview the homepage from a project and from What's next, with drafts included and marked. The preview MUST follow the rules for draft previews in spec 014.
- **FR-024**: The hints on the homepage fields and on What's next MUST match what this page does, and MUST suggest no more than six homepage projects without refusing more.
- **FR-025**: This feature MUST NOT need a database change.

**Unchanged**

- **FR-026**: Addresses, the sitemap, the RSS feed, and the homepage's title and description MUST stay as they are. Every other page MUST look as it did after spec 016.
- **FR-027**: The accessibility and contrast rules of spec 016 (its FR-023 to FR-025) MUST hold here for all ten colors.

### Key Entities

- **Homepage project**: A published project with its homepage switch on. The band uses its name, address, family, phrase, color, summary, logo, main picture and order.
- **Project color**: One of ten names stored in the CMS. The palette in the code gives each a background, a text color and a softer text color.
- **What's next**: The single CMS item behind the last tab.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With invented projects in each of the ten colors, a test measures every pair of text and background in the band, in both themes, and all reach 4.5 to 1 for text and 3 to 1 for marks.
- **SC-002**: With one, two, five and eight projects, at 360, 768 and 1280 pixels in both themes, nothing is cut off, overlaps or runs off the side, including a phrase of 24 characters.
- **SC-003**: Changing a project's color, phrase, order or homepage switch in the CMS changes the page at the next update, with no change to the code.
- **SC-004**: A search of the homepage's code finds no project's name.
- **SC-005**: With a draft homepage project that has a logo and screenshot, a search of the finished files finds none of its name, address, phrase or artwork.
- **SC-006**: Every tab and link in the band can be reached and used with the keyboard alone, and an automatic accessibility check finds no serious problem on any tab.
- **SC-007**: With less motion asked for, the band doesn't change in 30 seconds. With JavaScript off, every homepage project can still be opened.
- **SC-008**: When the band moves by itself, nothing below it shifts.
- **SC-009**: The homepage's own files, without fonts and pictures, grow by less than 30 KB over spec 016.

## Assumptions

- **Which projects have tabs at launch isn't settled here.** It is a switch in the CMS, and spec 020 fills in the day-one content. The mockup shows Remo and Deacon with tabs. The other projects on today's site keep their pages and their place on the Projects page as they are.
- **The later mockup wins over the design system**, as in spec 016. The design system says text never types itself, and the later homepage mockup types it. The owner kept the typing, and the design system is corrected to match.
- **Two additions to the mockup**: the pause button, because movement that lasts more than five seconds needs a way to stop it, and the "See all projects" link, because projects without a tab leave the homepage.
- **Every post shows its summary.** The mockup shows two of the four, with no rule for which.
- **Until launch content is entered, the real homepage shows only What's next**, because no project has its homepage switch on yet. Checks use invented projects.
- **The project's summary is the band's text.** Today's summaries are longer than the mockup's lines, so they may need shortening when the launch content is written.
- **Implementation context for planning**:
  - Checked on a drawing of the mockup with one to eight projects: tabs fit in one row at 1280 pixels for up to five projects, and in two rows for eight. On a 360-pixel phone, eight projects take five rows.
  - Mixing 80% of the text color with 20% of the background gives a softer text color that passes on all ten. Coral is the tightest, at 4.80 to 1. The mockup's own five also pass, and are to be kept.
  - Ink is 1.19 to 1 and Navy 1.39 to 1 against the dark theme's page, which is why FR-010 asks for a border.
  - Artwork is kept out of every export by three guards (spec 013). This feature has to copy out the published pieces it uses and leave those guards in place for the rest.
  - The menu is shared by every page, so the band has to hand it the picked colors without the menu knowing about projects.
  - Today's older fields (status, tier) are still read by the Projects page until spec 018.

## Dependencies

- Specs 013, 014 and 016. The first two are merged to `main`, and 016 is on the `redesign` branch.
- Nothing from AWS. Spec 015 can be built at the same time.
- Spec 018 uses the shared color part from FR-012.

## Out of Scope

- Colors on the Projects list, project pages and the blog (specs 018 and 019). FR-012 prepares them.
- Writing launch content: phrases, shorter summaries, screenshots, logos and turning on homepage switches (spec 020).
- The status badge on the homepage. The mockup has none there.
- A new homepage title and description for search engines (spec 020).
- Colors outside the palette of ten.

## Constitution Alignment

- **I. Migration & Change Integrity**: Addresses don't change, and the live site stays as it is until launch.
- **II. Type Safety & Modern Standards**: One palette and one shared color part serve every page.
- **III. Content Preservation & Ownership**: The page is written entirely in the CMS. Posts are untouched.
- **IV. Progressive Enhancement**: The band works without motion and without JavaScript, and this step can be tested by itself.
- **V. Static Publishing & Operations**: Same build, same delivery and the same check for unannounced projects.
