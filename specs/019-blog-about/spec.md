# Feature Specification: The Blog, Posts and About

**Feature Branch**: `019-blog-about`
**Created**: 2026-12-30
**Status**: Built, waiting on the `redesign` branch until launch
**Input**: User description: "Write the spec for the blog list, the posts and the new About page". Step 7 of the redesign build plan, and the last set of pages before launch.

## Overview

The blog list, every post and a new About page get the redesign's layouts.

The blog opens on the newest post, large, with the rest by year under it, and buttons that show one topic. A post gets its reading time, a list of its sections, the projects it is about, and two more posts to read. About is a new page, written entirely in the CMS, that says what the studio is, what it believes, what it makes and who is behind it.

Everything comes from the CMS fields that spec 013 added. No project's name and no wording about the founder is written in the code of these pages.

**Visitors see no change yet.** Like specs 016 to 018, this waits on the `redesign` branch until launch (spec 020).

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool, Moonquay) and an invented founder (Ada Wren), and pictures, tests and commits for it must do the same for anything that isn't on today's site.

## Clarifications

### Session 2026-12-29

- Q: Is the section called Blog or Journal? → A: Blog. (spec 016)
- Q: When does About join the menu? → A: When its page exists. (spec 016, FR-010)

### Open

None that the build depends on. The founder's wording, and where the contact button goes, are entered in the CMS for launch (spec 020). This feature supports a web address, an email address or no button.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find something to read (Priority: P1)

As a visitor, I see the newest post first, look through the others, and narrow them to a topic I care about.

**Why this priority**: The blog is the part of the site that changes most, and where links from elsewhere lead back to.

**Independent Test**: Publish six posts across two years and three topics, one of them about Lantern. Open the blog.

**Acceptance Scenarios**:

1. **Given** the six posts, **When** the page opens, **Then** the newest is large with its picture, topic, summary and date, and the others are rows, newest first, with a heading where the year changes.
2. **Given** the post about Lantern, **When** the visitor finds its row, **Then** Lantern's name is in it, with a small square of its color.
3. **Given** the topic buttons, **When** the visitor picks one, **Then** only posts with that topic show, the newest of them large, and "All" brings the rest back.
4. **Given** a post with two topics, **When** the visitor picks either, **Then** the post shows.
5. **Given** posts in one topic only, or none with a topic, **When** the page opens, **Then** there are no topic buttons.

---

### User Story 2 - Read a post (Priority: P1)

As a reader, I see how long a post is and what is in it, read it comfortably, and jump to the part I want.

**Why this priority**: Most visitors arrive on a post.

**Independent Test**: Open each post on today's site in the new layout, on a phone and a desktop, and compare its text with the old page.

**Acceptance Scenarios**:

1. **Given** a post with a picture, a topic and five sections, **When** it opens, **Then** the topic, title, summary, author, date, reading time and picture come first, in that order.
2. **Given** a wide screen, **When** the reader scrolls, **Then** the list of sections stays beside the text and marks the one being read.
3. **Given** a phone, **When** the post opens, **Then** the list of sections is closed above the text, and opens when pressed.
4. **Given** a link to one section, **When** it is opened, **Then** the page opens at that section.
5. **Given** a post about Lantern, **When** the reader reaches the end, **Then** Lantern is named there and leads to its page.

---

### User Story 3 - Learn who makes this (Priority: P1)

As a visitor deciding whether to trust the software, I find out what the studio is for and who is behind it.

**Why this priority**: It is the only page that is missing altogether.

**Independent Test**: Fill in every field of About in the CMS, publish it, and open the page. Then publish it again with only the headline.

**Acceptance Scenarios**:

1. **Given** a full About, **When** the page opens, **Then** it has the headline and introduction, what we believe with its principles, the three families, the founder, and the contact box, in that order.
2. **Given** Lantern and Tidepool are published in one family, **When** the visitor reaches the families, **Then** both are named there with their colors and lead to their pages. Moonquay, a draft, isn't there.
3. **Given** About with only a headline, **When** the page opens, **Then** nothing shows for what is empty.
4. **Given** About is published, **When** any page opens, **Then** About is in the menu between Blog and GitHub, and in the footer.

---

### User Story 4 - Keep reading (Priority: P2)

As a reader at the end of a post, I'm offered something related.

**Independent Test**: Publish posts that share a project, share a topic, and share nothing. Open the end of each.

**Acceptance Scenarios**:

1. **Given** other posts that share a project or topic, **When** the reader reaches the end, **Then** two of them are offered.
2. **Given** none do, **When** the reader reaches the end, **Then** the two newest other posts are offered.
3. **Given** it is the only post, **When** the reader reaches the end, **Then** there is no such section.

---

### User Story 5 - See it before anyone else does (Priority: P2)

As the site owner, I preview a draft post or a changed About in the new design.

**Independent Test**: Change About and a post, save both as drafts, and open their previews signed in and signed out.

**Acceptance Scenarios**:

1. **Given** a changed About that isn't published, **When** the owner presses Preview, **Then** the page shows the changes.
2. **Given** a draft post, **When** the owner previews it, **Then** it has everything visitors would get, its sections, reading time and projects included, and draft projects among them are marked.
3. **Given** someone who isn't signed in, **When** they open either address, **Then** they are asked to sign in and learn nothing about the draft.

### Edge Cases

- **No posts**: The blog shows its heading, "Nothing here yet. It's on the list." and the box about RSS.
- **One post**: It is the large one, with no list under it and no buttons.
- **The newest post has no picture**: The large card is words across its full width, with no empty frame. That is so for the newest post today.
- **A post without a topic**: It shows under "All" only, and has no topic beside it or above its title. Every post on today's site is like that until launch content is entered.
- **A topic no post has**: It has no button.
- **A post about a draft project**: That project isn't named anywhere on the site or in its files.
- **A post about several projects**: All are named, in the order set in the CMS.
- **Fewer than three sections**: There is no list of sections.
- **Two sections with the same heading, or a heading with symbols or accents only**: Each still has an address of its own.
- **A long title, a wide table, or a long word in code**: Nothing runs off the side of a phone.
- **About isn't published**: There is no About page, no link to it in the menu or footer, and no author box at the end of a post. A post's date and reading time still show.
- **About is taken down later**: The same, after the next update.
- **A family with no published projects**: Its words still show, without a list.
- **No portrait, quote, links or contact button**: Each is left out, and what is beside it fills the space.
- **An archived project**: It isn't in About's families. A post about it still names it.
- **JavaScript is off**: Every post shows, there are no topic buttons, and the list of sections works.
- **Forced colors or printing**: Every row, topic, project and link is readable without its background. A printed post leaves out the list of sections and what follows the text.

## Requirements *(mandatory)*

### Functional Requirements

**The blog list**

- **FR-001**: The page MUST open with "Blog", "We're up 2 know good." with the 2 drawn as in the logo, and the mockup's line under it.
- **FR-002**: The newest post MUST be a large card with its picture, "Latest", first topic, title, summary and date. The other posts MUST be rows with date, title, summary, first topic and projects, newest first.
- **FR-003**: A heading with the year MUST stand where the year differs from the post before.
- **FR-004**: The whole card or row MUST be one link, named by the post's title.
- **FR-005**: When posts have at least two different topics, buttons MUST show one topic or all, in the CMS's order of topics. The choice MUST be marked in more than color and told to a screen reader.
- **FR-006**: Each topic MUST have its own address, such as `/blog#trust-by-design`, which opens the page with that topic picked.
- **FR-007**: The page MUST end with a box, "Follow along.", that leads to the RSS feed.

**A post**

- **FR-008**: The top MUST have a path (Blog, then the first topic), the title, the summary, the author's name and portrait, the date and the reading time, and then the picture.
- **FR-009**: Reading time MUST be worked out from the text at 200 words a minute, rounded, with one minute as the least. Code counts as text.
- **FR-010**: The author's name, portrait and role MUST come from About in the CMS.
- **FR-011**: A post with three or more main sections MUST have a list of them, "On this page". On a wide screen it MUST stay beside the text and mark the section being read. On a narrow one it MUST be closed, above the text.
- **FR-012**: Every heading in a post MUST have an address made from its words, which stays the same while the words do. This MUST hold for project write-ups too.
- **FR-013**: The text MUST keep everything it has today: words, pictures, tables, code, diagrams, playlists and links.
- **FR-014**: After the text MUST come the post's topics, each leading to the blog with that topic picked, then its published projects, each with a square of its color and leading to its page, then the author with a link to About.
- **FR-015**: "Keep reading" MUST offer two other posts: first those that share a project, then those that share a topic, then the newest. Newest first within each.
- **FR-016**: The post's sharing picture MUST be its own picture when it has one, at 1200 by 630 pixels, and the studio's otherwise.

**About**

- **FR-017**: `/about` MUST show the CMS's About: headline and introduction; the belief and up to eight numbered principles on the studio's ink; the families; the founder's portrait, name, role, biography, quote and links; and the contact box. Anything empty MUST be left out, its heading included.
- **FR-018**: Each family MUST show its title and description from the CMS, and its published projects that aren't archived, each with a square of its color and leading to its page.
- **FR-019**: The contact box MUST have the CMS's button when both its words and address are filled in, and a link to the studio's GitHub.
- **FR-020**: About MUST be in the menu between Blog and GitHub, in the footer under Studio, and as "About the founder" under Connect when the founder is filled in. These links and the page MUST appear and leave together, with publishing and unpublishing.
- **FR-021**: The page MUST be in the sitemap while it is published, with a title and description from its headline and introduction.

**Project colors**

- **FR-022**: Where a post or About names a project, the name MUST come with a small square of its color, as in the Projects page's rows. A project without a color has no square.
- **FR-023**: The blog, posts and About MUST use the studio's own colors for everything else, the 2 in the menu's logo included, so that a colored page always means a project.

**In the CMS**

- **FR-024**: About MUST have a preview, live beside the fields and by its Preview button, under the rules for draft previews in spec 014.
- **FR-025**: The hints on the fields these pages read MUST match what the pages do.
- **FR-026**: This feature MUST NOT need a database change.

**Unchanged**

- **FR-027**: Every post's address and the RSS feed's contents MUST stay as they are. Other pages MUST look as they did after spec 018, apart from the menu and footer once About is published.
- **FR-028**: The accessibility rules of spec 016 (its FR-023 to FR-025) MUST hold on these pages.
- **FR-029**: Nothing about a draft post, a draft project or an unpublished About may be on these pages, in their data or in the finished files. The checks of specs 013 and 014 stay in place, and MUST cover About.

### Key Entities

- **Post**: A CMS entry. These pages use its title, address, summary, date, picture, text, topics and projects.
- **Topic**: One of four fixed names in the CMS. A post has up to three, and the first is its label.
- **About**: A single CMS item with the studio's words, the families' words, the founder and the contact box.
- **Project**: Its name, address, family, status and color, as in spec 018.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With none, one, two, six and thirty posts, at 360, 768 and 1280 pixels in both themes, nothing is cut off, overlaps or runs off the side.
- **SC-002**: The text of all four posts on today's site is the same, word for word, in the new pages.
- **SC-003**: Every post opens at the right section from each entry in its list, with the heading in view.
- **SC-004**: About with every field filled in, and with only a headline, both pass SC-001 and have no empty section.
- **SC-005**: Publishing About adds the page and all its links at the next update, and unpublishing removes them all, with no change to the code.
- **SC-006**: A search of the finished files for a draft post, a draft project linked to a published post, and an unpublished About finds none of their words.
- **SC-007**: A search of the code of these pages finds no project's name and no wording about the founder.
- **SC-008**: Every card, row, button, topic and section link works with the keyboard alone, and an automatic accessibility check finds no serious problem.
- **SC-009**: The script these pages add is less than 10 KB before compression, and nothing shifts while a post loads.

## Assumptions

- **What the page says is launch content.** The mockup's About, topics for the four posts, the portrait and the contact address are entered in the CMS as drafts for spec 020. The mockup names projects that aren't announced. The page can't, because it lists only published ones.
- **Differences from the mockup**:
  - The post at the top of the blog may have no picture, which the mockup doesn't show.
  - Topics on a post are the CMS's four only. The mockup also has a tag of its own, "AWS".
  - The author box uses the role from About instead of a second biography, so there is one place to edit.
  - Projects a post is about are named at its end. The mockup shows them only in the lists.
  - Dates stay as on today's site ("June 17, 2026").
- **Contact stays out of the footer.** Spec 016 settled that LinkedIn is enough there. The contact box on About is one press away.
- **No pages of older posts.** One page is fine up to a few dozen posts. Splitting it can wait.
- **One author.** Every post is by the founder. A second author would need a field.
- **Implementation context for planning**:
  - The menu and footer are fixed lists in `lib/navigation.ts` and `lib/site-shell.ts`, used by every page. They have to ask the CMS whether About is published. The CMS server's image is built without a database, so there it has to be asked while running.
  - `RichText` gives headings no addresses today. It is shared with project write-ups.
  - Post pictures are ordinary public images of about 1024 by 572 pixels. A sharing picture at 1200 by 630 is slightly enlarged and cropped, made in the export as in spec 018.
  - `lib/site-update/content.ts` already counts About as part of the site for updates and the dashboard. Its words aren't searched as an unannounced project's are, so SC-006 needs its own test.
  - `content/about/founder.md` keeps the old footer's biography. It can go once launch content is in the CMS.
  - `FamilyFilter` from spec 018 does nearly what the topic buttons need.

## Dependencies

- Specs 013, 014 and 016 to 018, all built. The last three are on the `redesign` branch.
- Nothing from AWS. Spec 015 can be built at the same time.

## Out of Scope

- Writing launch content: About's words, the portrait, the contact address, and topics and projects on the four posts (spec 020).
- Newsletters, comments, search and more than one author.
- A page of its own for each topic.
- New search titles and descriptions for the blog (spec 020).

## Constitution Alignment

- **I. Migration & Change Integrity**: Every post keeps its address and the feed doesn't change. The live site stays as it is until launch.
- **II. Type Safety & Modern Standards**: The same shared parts and the same square of color as the Projects page.
- **III. Content Preservation & Ownership**: Every post stays whole, and About is written entirely in the CMS.
- **IV. Progressive Enhancement**: Posts, lists and About are whole without JavaScript, and this step can be tested by itself.
- **V. Static Publishing & Operations**: Same build and delivery, with the same check for unannounced projects.
