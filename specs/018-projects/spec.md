# Feature Specification: The Projects List and Project Pages, in Color

**Feature Branch**: `018-projects`
**Created**: 2026-12-30
**Status**: Built, waiting on the `redesign` branch until launch
**Input**: User description: "Write the Projects spec". Step 6 of the redesign build plan: the project list by family, the smaller list, the archive, and the full project page, all made from CMS entries and each project in its own color.

## Overview

The Projects page and every project's own page get the redesign. A project has the same color everywhere: on its homepage tab, on its large card in the Projects list, and across the top of its page.

The Projects page groups projects by family. Those with the homepage switch on get a large card in their color, and the rest go in a smaller list. A project page opens with a band in the project's color, then what it does, how it works, how to get started, facts from GitHub, the write-up, and what is related.

Everything comes from the CMS fields that spec 013 added. No project's name is written in the code of these pages.

**Visitors see no change yet.** Like specs 016 and 017, this waits on the `redesign` branch until launch (spec 020).

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool, Moonquay), and pictures, tests and commits for it must do the same for any project that isn't on today's site.

## Clarifications

### Session 2026-12-27

- Q: Which projects get a large card on the Projects page? → A: Those with the homepage switch on, and only those. One switch does both.

### Session 2026-12-29

- Q: Do project colors matter in this step? → A: Yes. They are a firm requirement (FR-011 to FR-015).
- Q: Which colors are assigned? → A: Plum to Remo and Sky to Deacon. The other colors stay free for later projects.

### Session 2026-12-30

- Q: Does the Projects page end with What's next? → A: Yes, as the homepage does, so the page looks finished with one or two projects. (FR-009)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find a project (Priority: P1)

As a visitor, I see the projects by family, tell them apart by color, and open the one I want.

**Why this priority**: It is what the page is for, and it is where projects without a homepage tab are found.

**Independent Test**: Publish Lantern (Coral) and Tidepool (Mint) in two families with their homepage switches on, and Moonquay without it. Open the Projects page.

**Acceptance Scenarios**:

1. **Given** the three projects, **When** the page opens, **Then** Lantern and Tidepool have large cards in their colors under their own families, and Moonquay is in the smaller list of its family.
2. **Given** projects in two families, **When** the visitor picks one family's button, **Then** only that family shows, and "All projects" brings the rest back.
3. **Given** a card or a row, **When** the visitor picks it anywhere, **Then** that project's page opens.
4. **Given** projects in one family only, **When** the page opens, **Then** there are no filter buttons.

---

### User Story 2 - Understand one project (Priority: P1)

As a visitor on a project's page, I learn what it does, how it works and how to start, and I can see which project I'm in from its color.

**Why this priority**: Every card, tab and search result leads here.

**Independent Test**: Fill in every page field for Lantern, and only the name and summary for Moonquay. Open both pages.

**Acceptance Scenarios**:

1. **Given** Lantern's page, **When** it opens, **Then** the band at the top is Coral with its name, status, family, "get 2 know your workshop.", summary, links and main picture. The "2" in the menu's logo is Coral too.
2. **Given** Lantern's page, **When** the visitor scrolls, **Then** the sections come in the order of FR-017, and the last step of How it works is in Coral.
3. **Given** Moonquay's page, **When** it opens, **Then** it shows only what was filled in, with no empty headings, boxes or frames.
4. **Given** the dark theme, **When** either page opens, **Then** the project has the same color as in the light theme.

---

### User Story 3 - Announce a project from the CMS (Priority: P1)

As the site owner, I publish a project and it has its card and its page, with no change to the code.

**Why this priority**: Projects are announced one at a time.

**Independent Test**: Start with no projects. Publish one, two, five and eight invented ones, looking at the Projects page each time. Then unpublish one, and archive another.

**Acceptance Scenarios**:

1. **Given** one published homepage project, **When** the site updates, **Then** the Projects page has one family with one wide card, and looks finished.
2. **Given** a draft, **When** the site updates, **Then** nothing about it is on these pages or in the finished files, its place as a related or next project included.
3. **Given** a project whose status is Archived, **When** the site updates, **Then** it has left its family for the archive at the end of the list, and its page is still at its address with an Archived badge.
4. **Given** a project that was public, **When** the owner unpublishes it, **Then** its card and page are gone after the next update, and its address forwards to the Projects page.

---

### User Story 4 - Trust the facts (Priority: P2)

As a visitor, I see a project's latest release and license as GitHub has them, not as someone last typed them.

**Why this priority**: A page with an old version number is worse than one without.

**Independent Test**: Give Lantern a public repository with a release and a license. Update the site. Then repeat with GitHub out of reach.

**Acceptance Scenarios**:

1. **Given** a repository with a release and a license, **When** the site updates, **Then** the facts box shows both, the release's date, and the day they were read.
2. **Given** GitHub doesn't answer, **When** the site updates, **Then** the update still finishes, those two rows are left out, and the dashboard says so.
3. **Given** a repository with no release or no license, **When** the site updates, **Then** that row is left out.

---

### User Story 5 - See it before anyone else does (Priority: P2)

As the site owner, I preview a draft project's page in the new design.

**Independent Test**: Open the preview of a draft with every field filled in, signed in and signed out.

**Acceptance Scenarios**:

1. **Given** a draft, **When** the owner previews it, **Then** the page is the one visitors would get, with its color, picture and related projects, and drafts among those are marked.
2. **Given** someone who isn't signed in, **When** they open that address, **Then** they learn nothing about the draft.

### Edge Cases

- **No projects**: The page shows its heading and What's next.
- **A published project without a family**: It goes in a last group, "More projects". That is every project on today's site until launch content is entered.
- **A published project without a color**: Its page uses the studio's ink with paper text, and its row in the list has no color square.
- **One, two, three or more large cards in a family**: One is wide, with its screenshot beside the words if it has one. Two share a row. Three or more go three to a row, except that four go two to a row. On a phone, one to a row.
- **A phrase near the limit of 24 characters**: It wraps, on cards and on the page.
- **No phrase**: The project's name takes the large type at the top of its page.
- **A logo**: It replaces the name in type on the card and in the band, and the name stays readable by a screen reader.
- **No screenshot or terminal example**: The band has the words only, with no empty frame.
- **Getting started is empty, but there are facts**: The facts box stands beside the write-up.
- **A related project is a draft, archived or deleted**: A draft or deleted one is left out. An archived one stays, with its badge.
- **It is the last or only project**: The box at the foot of its page leads to What's next instead of a next project.
- **The homepage switch is on and the status is Archived**: The CMS doesn't publish it, and says which of the two to change.
- **An unpublished project that was never announced**: Its address gives the normal "not found" page, the same as an address that never existed.
- **JavaScript is off**: Everything shows, and the filter buttons don't.
- **Forced colors or printing**: Every card, row, status and link is readable without its background.

## Requirements *(mandatory)*

### Functional Requirements

**The Projects page**

- **FR-001**: The page MUST open with "Everything we build." and the mockup's line under it.
- **FR-002**: Published projects MUST be grouped by family, in this order: Tools for builders (Developer tools), Infra for independence (Self-hosted infrastructure), Apps for everyday life (Applications). Each has the mockup's sentence. A family with nothing published MUST NOT show.
- **FR-003**: In each family, projects with the homepage switch on MUST have a large card with their name or logo, status, summary and "get 2 know your…" line, in the CMS's order.
- **FR-004**: A family's other projects MUST be in a list of rows with name, summary and status, headed "More developer tools" and so on when there are large cards above it.
- **FR-005**: The whole card or row MUST be one link, named by the project.
- **FR-006**: When two or more families have projects, filter buttons MUST show one family or all. The choice MUST be marked in more than color, and MUST be told to a screen reader.
- **FR-007**: Each family MUST have its own address on the page, such as `/projects#developer-tools`.
- **FR-008**: Projects with the status Archived MUST be in a list called "The archive" at the end, and nowhere else on the page. It MUST NOT show while it is empty.
- **FR-009**: The page MUST end with the headline, line and link of What's next from the CMS, in the studio's ink.
- **FR-010**: Tags leave the cards. They stay on the project page.

**Project colors**

- **FR-011**: A project's color MUST fill its large card and the band at the top of its page. It MUST come from the CMS entry's color name and the one palette in the code, through the shared part made in spec 017. No project's name may be tied to a color in the code.
- **FR-012**: On a project's page, the "2" in the menu's logo and the last step of How it works MUST take its color. The "Next project" box MUST be in the next project's color.
- **FR-013**: Wherever another project is named in a row (the smaller list, the archive, "Works well with"), a small square MUST show its color. A project without one has no square.
- **FR-014**: A project's color MUST be the same in the light and dark themes. In the dark theme, colored cards, bands and boxes MUST have a thin border.
- **FR-015**: The line under the current menu item MUST stay in the studio's color, because several project colors are too faint against the page for a line that thin. All ten colors MUST reach the contrast in SC-001.

**The project page**

- **FR-016**: The band MUST show the name or logo, status, family, "get 2 know your…" line, summary, the CMS entry's links as buttons with the primary one first, and the main picture. Above it is a path: Projects, the family, the project.
- **FR-017**: The page MUST then have, in this order: What it does, How it works, Getting started with the facts box, the write-up from Details, Technologies (the tags), Works well with and From the blog, and the box to the next project. Each MUST be left out when it has nothing to show.
- **FR-018**: The code example MUST be shown exactly as typed, in the shared code block.
- **FR-019**: The write-up MUST keep all its text, pictures, tables, code and diagrams.
- **FR-020**: Works well with MUST list up to three related projects with their notes. From the blog MUST list the three newest posts linked to the project. Only published ones may be on the page or in its data.
- **FR-021**: Next project MUST be the next one in the CMS's order that is published and not archived. After the last one, the box MUST show What's next.
- **FR-022**: The page's sharing picture MUST be the project's screenshot when it has one, and the studio's otherwise.

**Facts from GitHub**

- **FR-023**: The facts box, "At a glance", MUST show the repository, latest release with its date, license, status and Runs on. A fact that is missing MUST have no row.
- **FR-024**: Release and license MUST be read from GitHub at each site update, for published projects with a public repository. The box MUST say on which day.
- **FR-025**: The latest release is the newest full one. When there are only pre-releases, it MUST be the newest of those, marked "Pre-release".
- **FR-026**: Reading MUST need no key or account, MUST NOT send anything but the repository's name, and MUST stop waiting after a few seconds. A failure MUST NOT stop or fail an update. It MUST be on the CMS dashboard with the project it concerns.

**Leaving the site**

- **FR-027**: When a project that has been announced is unpublished, its address MUST forward to the Projects page, as a temporary forward, until it is published again. This MUST NOT need its name in the code.
- **FR-028**: The address of a project that was never announced MUST NOT forward, because that would show that it exists.

**In the CMS**

- **FR-029**: A draft's preview MUST show the new page and follow the rules for draft previews in spec 014.
- **FR-030**: The hints on the fields these pages read MUST match what the pages do.
- **FR-031**: The CMS MUST refuse to publish a project that is archived and has its homepage switch on.
- **FR-032**: This feature MUST NOT need a database change. The fields only the old pages read (status on the current site, tier, hero image) stay in the CMS until after launch, and the new pages MUST NOT read them.

**Unchanged**

- **FR-033**: Addresses, the sitemap and the RSS feed MUST stay as they are. The homepage and every other page MUST look as they did after spec 017.
- **FR-034**: The accessibility rules of spec 016 (its FR-023 to FR-025) MUST hold on these pages.
- **FR-035**: The published files MUST contain the logos and screenshots of published projects that these pages show, and no others. The three guards of spec 013 and the check of spec 014 stay in place.

### Key Entities

- **Project**: A CMS entry. These pages use its name, address, family, status, homepage switch, order, phrase, color, logo, main picture, summary, links, tags, page sections, repository, Runs on, related projects and write-up.
- **Project color**: One of ten names stored in the CMS, drawn by the shared part from spec 017.
- **GitHub facts**: The latest release, its date and the license, read at each update and stored nowhere else.
- **What's next**: The single CMS item that also ends the homepage's band.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With invented projects in each of the ten colors, a test measures every pair of text and background on cards, bands, steps and boxes, in both themes. All reach 4.5 to 1 for text and 3 to 1 for marks.
- **SC-002**: With none, one, two, five and eight projects, at 360, 768 and 1280 pixels in both themes, nothing is cut off, overlaps or runs off the side, including a phrase of 24 characters.
- **SC-003**: A project page with every field filled in, and one with only a name and summary, both pass SC-002 and have no empty section.
- **SC-004**: Changing a project's color, family, status, order or homepage switch in the CMS changes both pages at the next update, with no change to the code.
- **SC-005**: A search of the code of these pages finds no project's name, apart from the three diagrams that existing write-ups use.
- **SC-006**: With a draft that is another project's related project and next in order, a search of the finished files finds none of its name, address, phrase, repository or artwork.
- **SC-007**: With GitHub out of reach, an update finishes, and the pages differ only in the release and license rows.
- **SC-008**: The text of all five write-ups on today's site is the same, word for word, in the new pages.
- **SC-009**: Every card, row, button and link works with the keyboard alone, and an automatic accessibility check finds no serious problem on either page.
- **SC-010**: An unpublished project's old address leads to the Projects page, and a made-up address gives "not found".

## Assumptions

- **Which projects are on the site at launch isn't settled here.** Publishing, the homepage switch and Archived are all choices in the CMS, and spec 020 fills in the day-one content. This feature supports each of them.
- **The archive is a list on the Projects page.** The mockup has a button to a page of its own, which would hold a few rows at most and need its own address.
- **Additions to the mockup**: What's next at the end, color squares in the smaller list, a group for projects without a family, and Technologies on the project page, because today's pages have it and the mockup gives the tags no place.
- **The highlighted step is the last one.** The mockup highlights "You decide", its last, and the CMS has no field for choosing another.
- **Sections and write-up can repeat each other.** Today's write-ups have their own "How it works" and "Getting started". They stay whole until the launch content is written.
- **The old banner pictures leave these pages.** The new design uses the logo and main picture.
- **Implementation context for planning**:
  - Drawn from the mockups with one, two, five and eight projects and two project pages, at three widths: nothing runs off the side. On a 360-pixel phone, the mockup's wide card sets its status badge and arrow against the card's edge, so it needs right padding there.
  - GitHub answers 60 requests an hour for each address without a key. Two requests a project is far below that for one update, but previews need to remember an answer for a while.
  - `scripts/deploy-static.ts` already writes one hosting rule for each page (`lib/build/amplify-rules.ts`). Forwards for unpublished projects can be made the same way, ahead of the "not found" rule. Spec 015 replaces the hosting and has to carry them over.
  - `announcedAt` (spec 014) says whether a project has been public.
  - `lib/home/band.ts` picks the artwork to copy for homepage projects. It has to include logos and screenshots on every published project's page.
  - `ProjectDetailClient` counts clicks on the primary link. Keep that.

## Dependencies

- Specs 013, 014, 016 and 017. The last two are on the `redesign` branch.
- Nothing from AWS. Spec 015 can be built at the same time.

## Out of Scope

- Colors on blog posts, and the About page (spec 019).
- Writing launch content: families, statuses, phrases, shorter summaries, page sections, screenshots, logos and turning on homepage switches (spec 020).
- A preview of the whole Projects page with drafts in it. The homepage preview and each project's own preview show the same words, color and pictures.
- Commands read from a project's release documents. The CMS has a field for them.
- New search titles and descriptions for these pages (spec 020).
- Removing the old CMS fields (after launch).

## Constitution Alignment

- **I. Migration & Change Integrity**: Addresses don't change, and one that leaves forwards. The live site stays as it is until launch.
- **II. Type Safety & Modern Standards**: One palette, one shared color part and one set of project fields serve every page.
- **III. Content Preservation & Ownership**: Every write-up stays whole, and the pages are written entirely in the CMS.
- **IV. Progressive Enhancement**: Both pages work without JavaScript, and this step can be tested by itself.
- **V. Static Publishing & Operations**: Same build and delivery, the same check for unannounced projects, and an update never depends on GitHub answering.
