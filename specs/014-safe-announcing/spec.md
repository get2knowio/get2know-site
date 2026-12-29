# Feature Specification: Safe Announcing

**Feature Branch**: `014-safe-announcing`
**Created**: 2026-12-28
**Status**: Built, not yet on the live CMS
**Input**: User description: "Write the step 2 spec". Step 2 of the redesign build plan: publishing a project is how it is announced, and until then nothing about it reaches the public site.

## Overview

The owner announces projects one at a time, by pressing Publish on each one. This feature makes that safe in both directions. A project that hasn't been announced can't slip onto the site, and a project that is taken down leaves it without another publish.

**Announcing works the way it does today**: write a draft, preview it, press Publish. What's new is that the CMS checks the finished site before sending it out, says why when it stops, and keeps publishing in the owner's hands.

**Visitors see no change** while every project on today's site stays published.

This spec lives in a public repository. Its examples use invented project names (Lantern, Tidepool), and tests and commits for it must do the same.

## Clarifications

### Session 2026-12-26

- Q: Where are projects managed, and when do they appear? → A: Every project is managed in the CMS and added to the site one at a time, as it is announced. Unannounced projects stay off the site.

### Session 2026-12-28

- Q: What happens when an unannounced project's name turns up in the finished site? (was O-1) → A: The update stops, the live site stays as it is, and the dashboard says where the name is. The owner can allow a name, project by project. (FR-008, FR-010)
- Q: Can an AI assistant's key still publish posts? (was O-2) → A: Yes, as it can today. Only projects are limited to the owner. (FR-013)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nothing about an unannounced project gets out (Priority: P1)

As the site owner, I write drafts for projects I haven't announced, with their names, images and links. I can publish anything else without checking whether one of them is showing.

**Why this priority**: A name that gets out can't be taken back. Several projects will wait as drafts at the same time.

**Independent Test**: Create a draft called Lantern with an image, a logo and a repository. Link a published post to it, then publish the post. Search the finished site files for each of them.

**Acceptance Scenarios**:

1. **Given** the draft Lantern with its own images, **When** any post is published, **Then** none of Lantern's images are in the finished files, in any size.
2. **Given** a published post linked to Lantern, **When** the site updates, **Then** the post's page shows no sign of the link.
3. **Given** a post that mentions Lantern in its text, **When** the post is published, **Then** the update stops, the live site stays as it was, and the dashboard names Lantern and the post.
4. **Given** that stopped update, **When** the owner allows Lantern's name or edits the post, **Then** the next update goes through.
5. **Given** someone who isn't signed in to the CMS, **When** they open Lantern's preview address, **Then** they are asked to sign in and learn nothing about it.

---

### User Story 2 - Announce by publishing (Priority: P1)

As the site owner, I press Publish on Lantern, and it appears everywhere it should.

**Why this priority**: This is the moment the whole redesign is built around.

**Independent Test**: Publish the draft Lantern and wait for the update to finish. Check the Projects page, its own page and the sitemap.

**Acceptance Scenarios**:

1. **Given** the draft Lantern, **When** the owner publishes it, **Then** its page, its entry on the Projects page and its sitemap line are live after one update, with its images.
2. **Given** a published post already linked to Lantern, **When** Lantern is published, **Then** the link is available to the post's page without editing the post.
3. **Given** Lantern was just announced, **When** the owner opens its entry, **Then** the entry shows the date it was announced.

---

### User Story 3 - Take something down (Priority: P1)

As the site owner, I unpublish or delete a project or a post, and it leaves the site by itself.

**Why this priority**: Today the page stays live until something else is published, and nothing says so.

**Independent Test**: Publish Lantern, then unpublish it and touch nothing else. Wait for the update and check every place it appeared. Repeat with a post, and with deleting.

**Acceptance Scenarios**:

1. **Given** the published project Lantern, **When** the owner unpublishes it, **Then** its page, its entry on the Projects page, its sitemap line and its images are gone after one update.
2. **Given** a published post, **When** the owner deletes it, **Then** it leaves the blog, the RSS feed and the sitemap after one update.
3. **Given** a published project, **When** the owner saves a draft of a change to it, **Then** the site doesn't update and the live page stays as it was.
4. **Given** a project taken down, **When** the owner looks at the dashboard, **Then** it is marked as taken down, not as never published.

---

### User Story 4 - Only the owner announces (Priority: P2)

As the site owner, I let AI assistants write and edit project entries, and I am the only one who can put them on the site or take them off.

**Why this priority**: An assistant's key can publish a project today. One wrong instruction would announce it.

**Independent Test**: With an assistant's key, try to create a published project, publish a draft, edit a live project and unpublish one.

**Acceptance Scenarios**:

1. **Given** an assistant's key that may edit projects, **When** it tries to publish or unpublish one, **Then** the CMS refuses and says that the owner has to do it.
2. **Given** a published project, **When** an assistant changes it, **Then** the change is saved as a draft that waits for the owner, and the live page stays as it was.
3. **Given** that waiting change, **When** the owner opens the dashboard, **Then** it is listed there to publish.

---

### User Story 5 - Know whether the site is up to date (Priority: P2)

As the site owner, I open the dashboard and see whether the live site matches the CMS, and what to do when it doesn't.

**Why this priority**: The new check can stop an update. If that isn't visible, the site quietly falls behind.

**Independent Test**: Stop an update with the name check, fail one on purpose, and restart the CMS while one is waiting. Look at the dashboard after each.

**Acceptance Scenarios**:

1. **Given** an update that the check stopped, **When** the owner opens the dashboard, **Then** it says what was found, on which page, and the two ways to fix it.
2. **Given** a project taken down while updates are failing, **When** the owner opens the dashboard, **Then** it says that the project is still on the live site.
3. **Given** an update that is waiting or running, **When** the CMS restarts, **Then** it runs an update by itself after starting.
4. **Given** a new post set to be shared, **When** its update stops or fails, **Then** nothing is shared until an update puts the post on the site.

---

### Edge Cases

- **A project's name is an ordinary word**: The check looks for the whole name with the same capitals, so "lantern" in a sentence doesn't stop anything and "Lantern" does. The owner can allow the name.
- **A post must mention a project before it is announced**: The owner allows that project's name. Its address, repository and images are still checked.
- **A project was published by mistake**: The owner unpublishes it and clears its announced date. The check then protects it again.
- **A post still mentions a project that was taken down**: The update goes through, and any link to its page stops working. Taking something down must never wait for other pages to be edited.
- **A name was found, and something else has to come down urgently**: Every update passes the same check, so the owner clears the first problem or allows the name. The dashboard says so.
- **The same image is used by a draft and by a published post**: It stays, because a published page uses it.
- **Several things are published or taken down at once**: They share one update, as they do today, and the last state wins.
- **A draft that isn't on the site is deleted**: No update runs, because nothing public changed.
- **The name is inside a picture**: The check can't read words in images. The owner has to look.

## Requirements *(mandatory)*

### Functional Requirements

**What reaches the site**

- **FR-001**: The finished site files MUST contain only images that a published page uses, in the sizes it uses. This covers projects, posts and About.
- **FR-002**: A link from published content to a project that isn't published MUST be left out of everything handed to a public page, not only hidden on it.
- **FR-003**: Project artwork MUST stay out of the site files, as it does today, until a later spec puts it on a page. That spec MUST follow FR-001.
- **FR-004**: A draft's preview MUST open only for someone signed in to the CMS. Someone who isn't signed in MUST NOT learn a draft's name, address or content from the CMS, or see its list of images.
- **FR-005**: A project card written into today's homepage MUST NOT show when that project isn't published.

**The check before each update**

- **FR-006**: Each project MUST record the date it was first published, as its announced date. Projects that are already published when this feature arrives MUST count as announced. Only the owner can clear the date.
- **FR-007**: A project with no announced date is unannounced. Every update MUST search all of the finished files, and their file names, for these details of each unannounced project:
  - its name, as a whole word with the same capitals
  - its page address and its GitHub repository, in any capitals
  - its images and artwork
- **FR-008**: When the check finds one, the update MUST stop before anything is sent out, and the live site MUST stay as it was.
- **FR-009**: The check MUST also stop an update that has a page, a sitemap line or a feed entry for any post or project that isn't published. Once a project has been announced, a mention of it in a published page MUST NOT stop an update, even after it is taken down.
- **FR-010**: Each project MUST have a switch that allows its name on the site before it is announced, off by default. It MUST NOT allow its address, repository or images.
- **FR-011**: If the check can't run or can't finish, the update MUST stop.

**Publishing and taking down**

- **FR-012**: The site MUST update by itself when a post or a project is published, unpublished or deleted, and when What's next or About is published or unpublished. Merch items MUST follow the same rule. Saving a draft, or deleting an entry that isn't published, MUST NOT start an update.
- **FR-013**: Only a person signed in to the CMS can publish, unpublish or delete a project, clear its announced date, or allow its name. An AI assistant's key MUST be refused, with a message that says why. Its access to posts stays as it is today.
- **FR-014**: A change that an assistant makes to a published project MUST be saved as a draft that waits for the owner, whatever the assistant asked for.
- **FR-015**: A waiting update MUST survive a restart of the CMS.
- **FR-016**: A new post MUST be shared on social media only after an update has put it on the site, and only once.

**What the owner sees**

- **FR-017**: The dashboard MUST say whether the live site matches the CMS. When it doesn't, it MUST say whether an update is waiting, running, stopped by the check or failed.
- **FR-018**: When the check stops an update, the dashboard MUST list each project, what was found and where, in words that lead to the page or entry to fix. It MUST link to the project, and MUST name both ways to go on.
- **FR-019**: The dashboard MUST list anything that was taken down in the CMS but is still on the live site.
- **FR-020**: The dashboard's waiting list MUST tell apart a project that was never announced, one that was taken down, and one that is live with changes waiting. What's next and About MUST be in the list too.
- **FR-021**: What the check found MUST be visible only to someone signed in, and MUST NOT be sent to any outside service.

### Key Entities

- **Project**: Today's entry, plus an announced date and a switch that allows its name.
- **Site Update**: One build of the site and its delivery. It has a state (waiting, running, stopped, failed or live), a start and end time, and what the check found.
- **Finding**: One detail of one unannounced project, and the page or file it was found in.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With ten unannounced projects in the CMS, each with images, artwork and a linked post, a search of the finished files finds none of their names, addresses, repositories or images.
- **SC-002**: For each kind of detail in FR-007, a planted example stops the update every time, and the live site is unchanged.
- **SC-003**: Publishing the same content before and after this feature gives the same pages, sitemap and RSS feed.
- **SC-004**: A project that is published, unpublished or deleted appears on or leaves every public page within one update, and within 10 minutes when nothing else is running.
- **SC-005**: An assistant's key fails at every attempt to publish, unpublish or delete a project, or to change a live one.
- **SC-006**: From the dashboard alone, the owner can say why an update stopped and fix it.
- **SC-007**: The check adds less than 30 seconds to an update.

## Assumptions

- **Publishing is announcing.** There is no separate announce button and no scheduled announcement.
- **Everyone with a CMS sign-in counts as the owner**, because the site has one author. Assistants use keys, not sign-ins.
- **The check protects projects only.** A draft post's title isn't searched for, because it is often made of ordinary words. Its page, images and address are still covered.
- **GitHub is outside this feature.** A public repository is already visible there, whatever the site says.
- **A project taken down has already been seen.** Its name may stay in old posts, and copies may stay in search engines and other sites.
- **Implementation context for planning**:
  - The publish hook reacts only when an entry ends up published, and there is no hook on delete. Payload reports a draft saved over a live entry and an unpublish in similar ways, so the two have to be told apart.
  - The export's clean-up removes unused full-size originals and keeps every resized copy, used or not.
  - The queue of waiting updates and the last result are held in memory only.
  - An assistant's update applies to the live entry unless it asks for a draft, so the rule has to be enforced in the CMS and not in the assistant's instructions.
  - The CMS keeps the newest 100 versions of an entry, so old versions can't prove that a project was ever published. That is why the date is stored.
  - Pages are given linked projects in full, drafts included. Today's pages pass on only the fields they show, so nothing leaks, and the new pages need the same care in one shared place.
  - This needs one small database change that only adds.

## Dependencies

- Spec 013, which is merged. The live CMS has to run it before this feature is released there.
- Specs 017 (homepage), 018 (project pages) and 019 (blog and About) build on FR-001 and FR-002. Spec 015 replaces how the site is delivered and MUST keep the check in front of it.
- Before the live CMS is updated: a fresh backup of its database and uploaded files.

## Out of Scope

- The new homepage, project pages, blog and About, and previews in the new design (specs 017 to 019).
- Forwarding the address of a project that was taken down to the Projects page (spec 020). Until then it shows the site's "not found" page.
- A sign-in on earlier versions of the site (spec 015).
- Scheduling, or announcing several projects as one step.
- Separate roles for different people in the CMS.

## Constitution Alignment

- **I. Migration & Change Integrity**: Public pages don't change, and a stopped update leaves the live site alone.
- **III. Content Preservation & Ownership**: Assistants' edits are kept as drafts and never lost.
- **V. Static Publishing & Operations**: The check runs where the site is built, before anything leaves the homelab.
- **VI. Self-Hosting & Data Ownership**: Unannounced work stays in the self-hosted CMS, behind its sign-in.
