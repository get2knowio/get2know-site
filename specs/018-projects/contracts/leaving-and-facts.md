# Contract: What an Update Passes On

For spec 015, which replaces the hosting, and for anything that reads the update's report.

| Field in the report | Written by | Read by | Holds |
|---|---|---|---|
| `withdrawn` | `build-static.ts` | `deploy-static.ts` | Addresses of projects that were announced and aren't published now |
| `unread` | `build-static.ts` | the CMS dashboard | `id` and `title` of published projects whose repository GitHub gave no answer for |

## Forwards

`withdrawnRules()` in `lib/build/amplify-rules.ts` makes two rules for each address, both 302 to `/projects`. They go where `deploy/amplify-redirects.json` has the `withdrawn-projects` slot, before the "not found" rule, which matches everything.

New hosting has to keep three promises:

1. A taken-down address forwards, with and without the last slash.
2. It works again at the next update after the project is published.
3. An address that was never public gives the same "not found" as one that never existed.

## Artwork

`publishArtwork` now reads every page of the export. It writes a logo, a screenshot at 720 and 1440 pixels, and a sharing picture under `/artwork/share/`, only for published projects and only those a page mentions.
