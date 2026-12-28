# Feature Specification: Project Fields in the CMS

**Feature Branch**: `013-project-fields`
**Created**: 2026-12-27
**Status**: Built, not yet on the live CMS
**Input**: User description: "Write the step 1 spec". Step 1 of the redesign build plan: add the fields the new design needs to projects and posts, and make the What's next tab and the About page editable.

## Overview

The redesign shows every project from its CMS entry, so the entry has to hold everything the new pages will show. This feature adds those fields. It also adds topics and linked projects to posts, and two new editable items: the homepage's What's next tab and the About page.

**Visitors see no change.** Today's pages keep reading today's fields. The new pages, built in later specs, will read the new ones.

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool), and tests and commits for it must do the same.

## Clarifications

### Session 2026-12-26

- Q: Where are projects managed? → A: Every project is managed in the CMS and added to the site one at a time, as it is announced. Unannounced projects stay off the site.
- Q: What does the homepage show when only one project is announced? → A: The project tabs always end with one more tab, headed "get 2 know what's next."

### Session 2026-12-27

- Q: Does the homepage switch also decide a project's size on the Projects page? (was O-1) → A: Yes, one switch. Only homepage projects get a large card, and the rest go in the smaller list. (FR-007)

### Open for the owner

Each item has a default, so planning can start before it is answered.

- **O-2. Can a post have more than one topic?** Default: up to three from the fixed list, and the first is the label shown beside the post. The alternative is exactly one. (FR-018)
- **O-3. What is the line under "get 2 know what's next."?** Default: "We add new projects as they're ready, so check back soon." with a link to the RSS feed. It can be changed in the CMS at any time. (FR-021)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nothing already there breaks (Priority: P1)

As the site owner, I update the CMS and find every project and post as I left it. I can still edit and publish them, and the live site looks the same.

**Why this priority**: The live site keeps running on this CMS until the redesign launches. A broken save or a changed page would affect readers now.

**Independent Test**: Update a copy of the CMS that holds the real content. Open, save and publish every project and post without filling in a new field, then compare the published site with the one from before the update.

**Acceptance Scenarios**:

1. **Given** a published project from before the update, **When** the owner changes its summary and publishes, **Then** it publishes without asking for any new field.
2. **Given** the updated CMS, **When** the site is published, **Then** every public page has the same address, text, links and images as before.
3. **Given** a draft or an older saved version from before the update, **When** the owner opens or restores it, **Then** its content is intact and the new fields are empty.

---

### User Story 2 - Describe a project fully before announcing it (Priority: P1)

As the site owner, I write a project's whole entry as a draft: its family, phrase, color, status, benefits, steps and related projects. It is ready to publish on the day I announce it.

**Why this priority**: This is the purpose of the feature. The homepage and project pages can't be built from the CMS until an entry holds what they show.

**Independent Test**: Create a draft called Lantern and fill in every new field in the browser. Save it, reopen it and confirm that every value is there. Publish another item and confirm that Lantern appears nowhere on the site.

**Acceptance Scenarios**:

1. **Given** a new draft, **When** the owner fills in only its name and saves, **Then** it is saved, however many fields are empty.
2. **Given** a draft marked for the homepage with no phrase or color, **When** the owner publishes it, **Then** publishing stops and names each missing field.
3. **Given** the color field, **When** the owner opens it, **Then** they pick one of ten named colors and can't type a color of their own.
4. **Given** the draft Lantern, **When** the owner adds Tidepool as a related project with a line on how the two fit together, **Then** both are saved in the order chosen.

---

### User Story 3 - Add a logo and a sharp screenshot (Priority: P2)

As the site owner, I upload a logo as SVG or PNG and a screenshot as PNG, and each stays exactly as sharp as the file I made.

**Why this priority**: The image library turns every upload into JPEG, which blurs interface text and removes transparency, and it refuses SVG. Entries can be written without artwork, because the design shows the project's name in type until a logo exists.

**Independent Test**: Upload an SVG logo, a transparent PNG logo and a PNG screenshot. Download each one and confirm that it matches the original. Then try an SVG that contains a script.

**Acceptance Scenarios**:

1. **Given** a transparent PNG, **When** it is uploaded as project artwork, **Then** it keeps its format, dimensions and transparency.
2. **Given** an SVG that contains a script, **When** it is uploaded, **Then** it is refused with a message that says why.
3. **Given** a screenshot with no description, **When** the owner saves it, **Then** the CMS asks for one.
4. **Given** artwork attached to a draft, **When** the site is published, **Then** the artwork is not in the published files.
5. **Given** uploaded artwork, **When** the CMS is updated to a newer version, **Then** the artwork is still there.

---

### User Story 4 - Give posts topics and projects (Priority: P2)

As the site owner, I mark a post with its topics and the projects it is about. Readers will later be able to filter the blog and find posts from a project's page.

**Why this priority**: The new blog and project pages need these links. Today's posts work without them.

**Independent Test**: Add two topics and one project to a published post and publish it. Confirm that the choices are saved in order and that the post's public page is unchanged.

**Acceptance Scenarios**:

1. **Given** a post, **When** the owner picks topics, **Then** they choose from four fixed topics and can put them in order.
2. **Given** a post linked to a draft project, **When** the post is published, **Then** the project's name and address appear nowhere on the site.

---

### User Story 5 - Edit What's next and About (Priority: P3)

As the site owner, I change the words of the What's next tab and the About page in the CMS, save a draft and publish when I'm ready.

**Why this priority**: These two items replace words that would otherwise be written in code. No page uses them until later specs.

**Independent Test**: Edit both, save drafts, reopen them, publish them and restore an earlier version of each.

**Acceptance Scenarios**:

1. **Given** the updated CMS, **When** the owner opens What's next for the first time, **Then** it already holds the settled headline and the default line and link from O-3.
2. **Given** the updated CMS, **When** the owner opens About for the first time, **Then** it is empty and is not published.
3. **Given** a published About, **When** the owner saves a draft of a change, **Then** the published version stays as it was.

---

### Edge Cases

- **A linked project is deleted**: Entries and posts that linked to it still open and save, without the link.
- **A project links to itself, or to the same project twice**: The CMS refuses it and says why.
- **Two projects use the same color**: Allowed. There are ten colors, and more projects than that are possible.
- **The picture choice changes from screenshot to terminal example**: The screenshot stays in the entry, so changing back loses nothing.
- **The project has no public repository or no release**: The repository field can stay empty, and the pages that show release facts must cope with there being none.
- **The status is changed for the new design**: Today's badge doesn't change, because it reads the old status.
- **A project is published before the redesign launches**: It appears on today's site, as it does now. Unannounced projects must stay drafts.
- **The update fails part-way**: The CMS must refuse to start instead of running with half its fields. It does this today with one exception, covered under Dependencies.

## Requirements *(mandatory)*

### Functional Requirements

**Existing content and pages**

- **FR-001**: Every existing project, post, draft, saved version, image and address MUST be unchanged by the update.
- **FR-002**: New fields MUST start empty on existing entries. No existing project or post may need a new field in order to save or publish.
- **FR-003**: Today's status, tier, order and hero image MUST stay, and today's pages MUST keep reading them. The CMS MUST label today's status, tier and hero image as used by the current site only.
- **FR-004**: Nothing added by this feature may appear in the published site files: no new text, no artwork and no linked project names.

**Projects**

- **FR-005**: A project MUST have one optional family: Developer tools, Self-hosted infrastructure or Applications.
- **FR-006**: A project MUST have an optional phrase of up to 24 characters that completes "get 2 know your…", such as "workshop". The hint MUST say to leave out "your" and the full stop.
- **FR-007**: A project MUST have a switch that puts it on the homepage, off by default. Today's order number MUST also set the order of homepage tabs. The same switch decides card size on the Projects page: large for homepage projects, the smaller list for the rest. There MUST NOT be a separate size setting.
- **FR-008**: A project MUST have an optional color, chosen by name from the ten in the palette below.
- **FR-009**: A project MUST have an optional new status, separate from today's: Active, Preview, Research, Deprecated or Archived.
- **FR-010**: Publishing a project that is on the homepage MUST require a family, a phrase and a color, and MUST name whichever is missing. Saving a draft MUST NOT require them.
- **FR-011**: A project MUST have an optional logo, and a choice of main picture: a screenshot, a terminal example of up to eight lines, or none.
- **FR-012**: A project MUST have these optional page sections, each with its own heading:
  - What it does: an opening line and up to six benefits, each with a title and a sentence or two.
  - How it works: up to six steps in order, each with a title and a sentence or two.
  - Getting started: up to six steps in order, and an optional code example that keeps its spacing exactly.
- **FR-013**: Today's long write-up MUST stay as the last part of the project's page content.
- **FR-014**: A project MUST have an optional public GitHub repository, entered as owner and name and checked for that form, and an optional "Runs on" line. The CMS MUST NOT ask for the latest release or the license, because the project page will read both from GitHub.
- **FR-015**: A project MUST have up to three related projects in a chosen order, each with an optional line on how the two fit together. Relating Lantern to Tidepool MUST NOT change Tidepool's entry.
- **FR-016**: Picking a related project that is still a draft MUST be allowed, and the picker MUST show which projects are drafts.

**Artwork**

- **FR-017**: Logos and screenshots MUST be uploaded to their own library, apart from today's images, with these rules:
  - Logos are SVG or PNG. Screenshots are PNG or WebP. Files are kept as uploaded.
  - A screenshot MUST have a description for people who can't see it. A logo uses the project's name.
  - An SVG that contains scripts, event handlers, embedded web pages or links to outside files MUST be refused.
  - Only someone signed in to the CMS can open artwork there.
  - Artwork MUST survive CMS updates, and MUST be stored where the CMS's existing backup of uploaded images covers it.

**Posts**

- **FR-018**: A post MUST have up to three optional topics in order, from this fixed list: Agentic engineering, Trust by design, Building platforms, Applied intelligence. (O-2)
- **FR-019**: A post MUST have optional linked projects. The picker MUST show which ones are drafts.

**What's next and About**

- **FR-020**: What's next and About MUST each be a single item in the CMS, with drafts, publishing and earlier versions like a post.
- **FR-021**: What's next MUST hold a headline, a supporting line, and a link with its label. It MUST start published, with the headline "get 2 know what's next." and the values in O-3, so the last homepage tab always has words to show.
- **FR-022**: About MUST hold:
  - a headline, an introduction and a belief statement
  - up to eight principles, each with a title and a sentence
  - a short title and description for each of the three families, with no typed project names, because the page will list published projects itself
  - the founder's portrait, name, role, biography, quote and links
  - a contact heading, a sentence, and a button label with its address
- **FR-023**: About MUST start empty. Its wording is settled when launch content is written.

**Editing**

- **FR-024**: Every new field MUST have a short hint that says where it will appear. Related fields MUST be grouped, so that name, summary, tags and links are still the first things on a project.
- **FR-025**: AI assistant keys that can edit projects or posts today MUST be able to read and fill in the new fields there. They MUST NOT gain access to artwork uploads, What's next or About.

### Palette

| Color | Background | Text on it |
| --- | --- | --- |
| Sunflower | `#FAD03E` | Ink `#173039` |
| Sky | `#9BDBFD` | Ink `#173039` |
| Coral | `#FFA28F` | Ink `#173039` |
| Lilac | `#D8BCFA` | Ink `#173039` |
| Mint | `#8DEFC5` | Ink `#173039` |
| Emerald | `#076450` | Paper `#F7F6F1` |
| Navy | `#1F3957` | Paper `#F7F6F1` |
| Plum | `#6C2E54` | Paper `#F7F6F1` |
| Indigo | `#433E7B` | Paper `#F7F6F1` |
| Brick | `#883324` | Paper `#F7F6F1` |

The entry stores the color's name. The new design holds the values, so a shade can change without editing projects.

### Key Entities

- **Project**: Today's entry, plus family, phrase, color, new status, homepage switch, logo, main picture, page sections, repository, "Runs on" line and related projects.
- **Project Artwork**: A logo or screenshot kept exactly as uploaded. A screenshot also has a description.
- **Related Project**: A one-way link from one project to another, with a position and an optional line.
- **Post**: Today's entry, plus ordered topics and linked projects.
- **What's Next**: The single item behind the last homepage tab.
- **About**: The single item behind the About page.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a copy of the live content, 100% of existing projects and posts save and publish with no new field filled in.
- **SC-002**: Before and after the update, a publish of the same content gives the same list of public addresses, and the same text, links and images on every page, in the sitemap and in the RSS feed.
- **SC-003**: With a draft project, its artwork and a published post linked to it in the CMS, a search of the published files finds none of the project's name, address or artwork.
- **SC-004**: The owner can enter everything shown on the design's full project page mockup, using only the browser. The two facts read from GitHub are the only exceptions.
- **SC-005**: A logo and a screenshot downloaded from the CMS are identical to the files uploaded.
- **SC-006**: Every color in the palette has a contrast of at least 4.5 to 1 with its text.
- **SC-007**: A restore from the backup taken just before the update returns the CMS to its earlier state, with all content and images.

## Assumptions

- **The change only adds.** Today's status, tier and hero image are removed after the redesign launches, in a later spec. Until then a project has two statuses, and only the old one shows on the site.
- **Filling in comes later.** This feature doesn't set the new status, topics, copy or artwork on any existing entry.
- **The new fields can't be previewed yet.** The CMS preview uses today's design until the new homepage and project pages are built.
- **The topic list and the ten colors are fixed in code.** Changing either is a small code change, because the blog filter and the design depend on them.
- **Limits come from the mockups, with room to spare.** The largest mockup has three benefits, four steps, three related projects and six principles.
- **Implementation context for planning**: The CMS is Payload with a Postgres database, and it runs pending database changes when it starts. The current status field already needed its own database name to avoid a clash with the built-in draft status, and the new one will too. The static build copies the public media folder into the site, and its clean-up step keeps resized images that no page uses, so the location chosen for artwork has to satisfy FR-004 without waiting for spec 014. The repository's daily database backup doesn't include uploaded files.

## Dependencies

- No other redesign spec. Specs 014 (safe announcing), 017 (homepage), 018 (project pages) and 019 (blog and About) build on this one.
- Before the live CMS is updated: a fresh backup of its database and uploaded files, and a check of which version it runs.
- Before the live CMS is updated: a check that its database carries no development marker (a `dev` row in the list of applied database changes). With that marker, today's startup check skips new changes, logs a warning and starts anyway, so the CMS would run without the new fields.
- This spec was written from the repository's main branch, last changed 2026-11-17.

## Out of Scope

- Any change to a public page, the menu or the CMS preview.
- Rebuilding the site when something is unpublished or deleted, removing unused images from the published files, checking the build for draft names, and limiting who can publish. These are spec 014.
- Reading releases and licenses from GitHub (spec 018).
- Listing unpublished changes to What's next and About on the CMS dashboard. The specs that put them on public pages add this.
- The app catalog, the beta note and other sections that only one project's mockup has.
- Merch, which stays as it is.

## Constitution Alignment

- **I. Migration & Change Integrity**: Addresses, content and pages don't change, and the update can be reversed from a backup.
- **III. Content Preservation & Ownership**: Existing content is kept in full, and all authoring stays in the browser.
- **IV. Progressive Enhancement**: This can be released and tested by itself, before any new page exists.
- **VI. Self-Hosting & Data Ownership**: Artwork and new content stay in the self-hosted CMS.
