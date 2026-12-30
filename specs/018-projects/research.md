# Research: The Projects List and Project Pages, in Color

## 1. The update asks GitHub once, before the build

`scripts/build-static.ts` reads the facts of every published project before it starts the build, and hands them over in `GITHUB_FACTS`. Pages are drawn by several workers, and each asking for itself would repeat questions and could give two answers in one update. A preview on the CMS server asks for its one project and remembers the answer for an hour.

Without a key, GitHub allows 60 questions an hour from one address. A project takes two, or three if it only has pre-releases.

## 2. No answer and no release are different

A repository without a release or license is a fact, and its row is left out. No answer (GitHub is down, the hourly limit is reached, the name is wrong or the repository is private) also leaves the rows out, and is listed on the dashboard, because only then is there something to do.

## 3. Forwards are written at delivery

Hosting rules are already written at each update. A project with `announcedAt` that isn't published gets two temporary rules, with and without the last slash, ahead of the "not found" rule. The list comes from the CMS, so no name is in the code, and a draft that was never announced isn't on it. Temporary (302), because a browser remembers a permanent one after the project returns.

## 4. The cards' layout follows their number

One is wide, two share a row, three or more go three to a row, four go two and two. The count is on the group as a class, so the styles need no script and no last row holds one card where it can be avoided.

## 5. One link on the name

A card or row has one link, on the project's name, that stretches over the whole of it. A link around everything would have a screen reader read the summary, status and phrase as the link's name.

## 6. The lettering is drawn once

The "get2know" lettering is 5 KB of shapes. On a page with eight cards it is drawn once and used by reference, in each card's color.

## 7. Found while building

- The mockup's wide card sets its badge against the edge of a 360-pixel phone. It has padding here.
- Sharing pictures need to be 1200 by 630 and a JPEG, because some sites don't show WebP.
- The homepage's test expected the logo to go back to the studio's colors on a project's page. It now keeps the project's.
- Today's five projects have no family, color or phrase, so at first they are all under "More projects" in ink. Filling those in is launch work.
