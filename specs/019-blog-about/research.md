# Research: The Blog, Posts and About

## 1. A page that isn't published isn't built

The static export writes a file for every page it knows, so an unpublished About would leave an `about.html` behind, even if it only said "not found". `build-static.ts` moves the page's folder aside for the build when About isn't published, as it already does for the CMS and the previews, and puts it back after.

## 2. The menu asks, and the empty build doesn't

The menu and footer ask the CMS once for each page they are drawn on. The CMS server's image is built with no database to ask, and only its "not found" page is made then. That one goes without the links, and no other page is affected.

## 3. A topic is in the address after `#`

`/blog#trust-by-design` opens the blog with that topic picked. A page of its own for each topic would be nearly empty for a long while, and a `?topic=` address reads as a separate page to a search engine. The list also listens for the menu's own Blog link, which brings every post back.

## 4. A heading's address comes from its words

Accents are taken off and symbols dropped. A second heading with the same words gets `-2`. A heading without letters gets `section`, and one that would take an address the page uses itself (such as `how-it-works` on a project's page) gets a number. Changing a heading's words changes its address, and adding a section doesn't change the others.

## 5. The list of sections is on the page twice

One is beside the text and one is closed above it, and the styles show one of them. That works without JavaScript and doesn't move anything while the page loads. The hidden one is hidden from screen readers too.

## 6. Reading time counts code

At 200 words a minute, as the spec says. The longest post on today's site comes to 11 minutes.

## 7. Found while building

- With no published post, or no published project, the export stopped: Next refuses a route with no page to make. Those routes are now left out as About is.
- On the CMS server's own copy of the site, a project's page with a repository failed the first time it was opened, since spec 018. The question to GitHub said "don't keep the answer", which Next doesn't allow for a page it keeps. Neither the previews nor the exported site were affected. It now keeps the answer for an hour, as was meant.
- The newest post on today's site has no picture, so its card has its own layout, with words across it.
- A long word in a post's title ran off a phone's screen in the list. The columns can now be narrower than their longest word.
